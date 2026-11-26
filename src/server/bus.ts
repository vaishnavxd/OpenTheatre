import "server-only";
import { EventEmitter } from "node:events";

export interface Change { rev: number; entities: string[]; caseId?: string }
// One emitter per process; survives dev hot reload.
const g = globalThis as unknown as { __otBus?: EventEmitter };
const bus = (g.__otBus ??= new EventEmitter().setMaxListeners(200));
export const publish = (c: Change) => bus.emit("change", c);
export const subscribe = (fn: (c: Change) => void) => { bus.on("change", fn); return () => { bus.off("change", fn); }; };
