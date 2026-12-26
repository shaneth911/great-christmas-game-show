"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { initialState, makeRoomCode, normaliseName } from "./logic";
import type { GameState, Player, Room } from "./types";

export type Listener = (room: Room | null, players: Player[]) => void;

export interface Backend {
  mode: "supabase" | "local";
  createRoom(state?: GameState): Promise<string>;
  findMyLatestRoom(): Promise<string | null>;
  subscribe(code: string, cb: Listener): () => void;
  setState(code: string, state: GameState): Promise<void>;
  /** self = registering from the contestant's own phone. */
  addPlayer(code: string, name: string, self: boolean): Promise<Player>;
  renamePlayer(id: string, name: string): Promise<void>;
  removePlayer(id: string): Promise<void>;
  getMyPlayer(code: string): Promise<Player | null>;
  myId(): Promise<string | null>;
}

export class FriendlyError extends Error {}

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let cached: Backend | null = null;
export function getBackend(): Backend {
  if (!cached) cached = URL && KEY ? new SupabaseBackend(createClient(URL, KEY)) : new LocalBackend();
  return cached;
}

/* ------------------------------------------------------------------ */
/* Supabase                                                            */
/* ------------------------------------------------------------------ */

class SupabaseBackend implements Backend {
  mode = "supabase" as const;
  constructor(private sb: SupabaseClient) {}

  private async uid(): Promise<string> {
    const { data } = await this.sb.auth.getSession();
    if (data.session?.user) return data.session.user.id;
    const { data: signed, error } = await this.sb.auth.signInAnonymously();
    if (error || !signed.user) {
      throw new FriendlyError(
        "Couldn't start a session. Check that Anonymous sign-ins are enabled in Supabase (Authentication > Sign In / Providers).",
      );
    }
    return signed.user.id;
  }

  async createRoom(state: GameState = initialState()) {
    const uid = await this.uid();
    for (let attempt = 0; attempt < 6; attempt++) {
      const code = makeRoomCode();
      const { error } = await this.sb.from("rooms").insert({ code, host_id: uid, state });
      if (!error) return code;
      if (error.code !== "23505") throw new FriendlyError(`Couldn't create the room: ${error.message}`);
    }
    throw new FriendlyError("Couldn't find a free room code. Please try again.");
  }

  async findMyLatestRoom() {
    const { data } = await this.sb.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) return null;
    const { data: rows } = await this.sb
      .from("rooms")
      .select("code")
      .eq("host_id", uid)
      .order("created_at", { ascending: false })
      .limit(1);
    return rows?.[0]?.code ?? null;
  }

  subscribe(code: string, cb: Listener) {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const load = async () => {
      const [{ data: room }, { data: players }] = await Promise.all([
        this.sb.from("rooms").select("code,host_id,state,created_at").eq("code", code).maybeSingle(),
        this.sb.from("players").select("*").eq("room_code", code).order("created_at"),
      ]);
      if (alive) cb((room as Room) ?? null, (players as Player[]) ?? []);
    };
    // Coalesce bursts of change events into a single refetch.
    const refetch = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(load, 120);
    };
    const channel = this.sb
      .channel(`room-${code}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "rooms", filter: `code=eq.${code}` }, refetch)
      .on("postgres_changes", { event: "*", schema: "public", table: "players", filter: `room_code=eq.${code}` }, refetch)
      // DELETE events can't be filtered by column, so listen to all of them and refetch.
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "players" }, refetch)
      .subscribe((status) => {
        if (status === "SUBSCRIBED") load();
      });
    const onWake = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("online", load);
    // Safety net in case a realtime message is missed.
    const poll = setInterval(load, 15000);
    load();
    return () => {
      alive = false;
      clearInterval(poll);
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("online", load);
      this.sb.removeChannel(channel);
    };
  }

  async setState(code: string, state: GameState) {
    const { data, error } = await this.sb
      .from("rooms")
      .update({ state, updated_at: new Date().toISOString() })
      .eq("code", code)
      .select("code");
    if (error) throw new FriendlyError(`Couldn't save: ${error.message}`);
    if (!data?.length) throw new FriendlyError("Changes weren't saved: this device isn't the host of this championship.");
  }

  async myId() {
    const { data } = await this.sb.auth.getSession();
    return data.session?.user.id ?? null;
  }

  async addPlayer(code: string, rawName: string, self: boolean) {
    const name = normaliseName(rawName);
    if (!name) throw new FriendlyError("Please enter your name.");
    const uid = await this.uid();
    if (self) {
      const existing = await this.getMyPlayer(code);
      if (existing) return existing;
    }
    const { data, error } = await this.sb
      .from("players")
      .insert({ room_code: code, name, user_id: self ? uid : null })
      .select()
      .single();
    if (error) {
      if (error.code === "23505") {
        if (self) {
          const mine = await this.getMyPlayer(code);
          if (mine) return mine;
        }
        throw new FriendlyError(`Someone called “${name}” has already joined. Try adding an initial, like “${name} S”.`);
      }
      if (error.code === "42501") throw new FriendlyError("Sorry, registration has closed for this show.");
      throw new FriendlyError(`Couldn't join: ${error.message}`);
    }
    return data as Player;
  }

  async renamePlayer(id: string, rawName: string) {
    const name = normaliseName(rawName);
    if (!name) throw new FriendlyError("Names can't be empty.");
    const { error } = await this.sb.from("players").update({ name }).eq("id", id);
    if (error) {
      if (error.code === "23505") throw new FriendlyError(`“${name}” is already taken.`);
      throw new FriendlyError(error.message);
    }
  }

  async removePlayer(id: string) {
    const { error } = await this.sb.from("players").delete().eq("id", id);
    if (error) throw new FriendlyError(error.message);
  }

  async getMyPlayer(code: string) {
    const { data } = await this.sb.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) return null;
    const { data: row } = await this.sb.from("players").select("*").eq("room_code", code).eq("user_id", uid).maybeSingle();
    return (row as Player) ?? null;
  }
}

/* ------------------------------------------------------------------ */
/* Local demo mode: localStorage, synced across tabs on one device.    */
/* ------------------------------------------------------------------ */

interface LocalDb {
  rooms: Record<string, Room>;
  players: Player[];
}
const DB_KEY = "gcgs:local-db";
const ME_KEY = "gcgs:local-me";

class LocalBackend implements Backend {
  mode = "local" as const;
  private listeners = new Set<() => void>();
  private channel: BroadcastChannel | null = null;

  constructor() {
    if (typeof window === "undefined") return;
    window.addEventListener("storage", (e) => e.key === DB_KEY && this.emit());
    if ("BroadcastChannel" in window) {
      this.channel = new BroadcastChannel("gcgs");
      this.channel.onmessage = () => this.emit();
    }
  }

  private read(): LocalDb {
    try {
      return JSON.parse(localStorage.getItem(DB_KEY) || "") as LocalDb;
    } catch {
      return { rooms: {}, players: [] };
    }
  }
  private write(db: LocalDb) {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
    this.emit();
    this.channel?.postMessage("changed");
  }
  private emit() {
    this.listeners.forEach((l) => l());
  }
  private me(): string {
    let id = localStorage.getItem(ME_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(ME_KEY, id);
    }
    return id;
  }

  async createRoom(state: GameState = initialState()) {
    const db = this.read();
    let code = makeRoomCode();
    while (db.rooms[code]) code = makeRoomCode();
    db.rooms[code] = { code, host_id: this.me(), state, created_at: new Date().toISOString() };
    this.write(db);
    return code;
  }

  async findMyLatestRoom() {
    const me = this.me();
    const rooms = Object.values(this.read().rooms).filter((r) => r.host_id === me);
    rooms.sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
    return rooms[0]?.code ?? null;
  }

  subscribe(code: string, cb: Listener) {
    const fire = () => {
      const db = this.read();
      cb(db.rooms[code] ?? null, db.players.filter((p) => p.room_code === code));
    };
    this.listeners.add(fire);
    fire();
    return () => void this.listeners.delete(fire);
  }

  async setState(code: string, state: GameState) {
    const db = this.read();
    if (!db.rooms[code]) throw new FriendlyError("Room not found.");
    db.rooms[code].state = state;
    this.write(db);
  }

  async addPlayer(code: string, rawName: string, self: boolean) {
    const name = normaliseName(rawName);
    if (!name) throw new FriendlyError("Please enter your name.");
    const db = this.read();
    const room = db.rooms[code];
    if (!room) throw new FriendlyError("We couldn't find that show.");
    const me = this.me();
    if (self) {
      const mine = db.players.find((p) => p.room_code === code && p.user_id === me);
      if (mine) return mine;
      if (room.state.lobbyLocked) throw new FriendlyError("Sorry, registration has closed for this show.");
    }
    if (db.players.some((p) => p.room_code === code && p.name.toLowerCase() === name.toLowerCase())) {
      throw new FriendlyError(`Someone called “${name}” has already joined. Try adding an initial, like “${name} S”.`);
    }
    const player: Player = {
      id: crypto.randomUUID(),
      room_code: code,
      name,
      user_id: self ? me : null,
      created_at: new Date().toISOString(),
    };
    db.players.push(player);
    this.write(db);
    return player;
  }

  async renamePlayer(id: string, rawName: string) {
    const name = normaliseName(rawName);
    if (!name) throw new FriendlyError("Names can't be empty.");
    const db = this.read();
    const p = db.players.find((x) => x.id === id);
    if (!p) return;
    if (db.players.some((x) => x.id !== id && x.room_code === p.room_code && x.name.toLowerCase() === name.toLowerCase())) {
      throw new FriendlyError(`“${name}” is already taken.`);
    }
    p.name = name;
    this.write(db);
  }

  async removePlayer(id: string) {
    const db = this.read();
    db.players = db.players.filter((p) => p.id !== id);
    this.write(db);
  }

  async myId() {
    return this.me();
  }

  async getMyPlayer(code: string) {
    const me = this.me();
    return this.read().players.find((p) => p.room_code === code && p.user_id === me) ?? null;
  }
}
