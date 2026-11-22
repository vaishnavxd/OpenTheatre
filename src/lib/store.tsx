"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  seedCases,
  seedEvents,
  seedNotes,
  seedNotifications,
  seedPatients,
  seedRooms,
  SESSION_USER,
} from "@/lib/mock-data";
import { CHECKLIST_TEMPLATE } from "@/types";
import type {
  AppNotification,
  DocumentationStatus,
  EventStatus,
  NewCaseInput,
  NewEventInput,
  NewPatientInput,
  OperativeNote,
  OrRoom,
  Patient,
  SessionUser,
  SurgicalCase,
  SurgicalEvent,
} from "@/types";

const STORAGE_KEY = "ot-copilot-demo-v1";

interface PersistedState {
  patients: Patient[];
  cases: SurgicalCase[];
  events: SurgicalEvent[];
  notes: OperativeNote[];
  notifications: AppNotification[];
  rooms: OrRoom[];
}

interface AppDataValue extends PersistedState {
  hydrated: boolean;
  user: SessionUser;
  addPatient: (input: NewPatientInput) => Patient;
  updatePatient: (id: string, patch: Partial<Patient>) => void;
  addCase: (input: NewCaseInput) => SurgicalCase;
  updateCase: (id: string, patch: Partial<SurgicalCase>) => void;
  toggleChecklistItem: (caseId: string, itemId: string) => void;
  startSession: (caseId: string) => void;
  endSession: (caseId: string) => void;
  addEvent: (input: NewEventInput) => SurgicalEvent;
  setEventStatus: (eventId: string, status: EventStatus) => void;
  updateEvent: (eventId: string, patch: Partial<SurgicalEvent>) => void;
  ensureNote: (caseId: string) => OperativeNote | undefined;
  updateNoteSection: (noteId: string, sectionId: string, content: string) => void;
  setNoteStatus: (noteId: string, status: DocumentationStatus) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
  patientById: (id: string) => Patient | undefined;
  caseById: (id: string) => SurgicalCase | undefined;
  noteForCase: (caseId: string) => OperativeNote | undefined;
  eventsForCase: (caseId: string) => SurgicalEvent[];
}

const AppDataContext = createContext<AppDataValue | null>(null);

function nextId(prefix: string, existing: string[], pad = 0): string {
  const max = existing.reduce((acc, id) => {
    const match = id.match(/(\d+)$/);
    if (!match) return acc;
    return Math.max(acc, Number(match[1]));
  }, 0);
  const next = max + 1;
  return `${prefix}${pad ? `${next}`.padStart(pad, "0") : next}`;
}

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [patients, setPatients] = useState<Patient[]>(seedPatients);
  const [cases, setCases] = useState<SurgicalCase[]>(seedCases);
  const [events, setEvents] = useState<SurgicalEvent[]>(seedEvents);
  const [notes, setNotes] = useState<OperativeNote[]>(seedNotes);
  const [notifications, setNotifications] = useState<AppNotification[]>(seedNotifications);
  const [rooms, setRooms] = useState<OrRoom[]>(seedRooms);
  const [hydrated, setHydrated] = useState(false);

  // Hydration must happen after mount. Reading localStorage during render would
  // make the server and client markup diverge, so the setState-in-effect rule is
  // intentionally disabled for this single load.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        if (Array.isArray(parsed.patients)) setPatients(parsed.patients);
        if (Array.isArray(parsed.cases)) setCases(parsed.cases);
        if (Array.isArray(parsed.events)) setEvents(parsed.events);
        if (Array.isArray(parsed.notes)) setNotes(parsed.notes);
        if (Array.isArray(parsed.notifications)) setNotifications(parsed.notifications);
        if (Array.isArray(parsed.rooms)) setRooms(parsed.rooms);
      }
    } catch {
      // Corrupt storage should never block the demo; fall back to seed data.
    } finally {
      setHydrated(true);
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Persist after hydration so the initial render always matches the server.
  useEffect(() => {
    if (!hydrated) return;
    const state: PersistedState = { patients, cases, events, notes, notifications, rooms };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage can be unavailable (private mode); the demo still works in memory.
    }
  }, [hydrated, patients, cases, events, notes, notifications, rooms]);

  const patientById = useCallback(
    (id: string) => patients.find((patient) => patient.id === id),
    [patients],
  );

  const caseById = useCallback(
    (id: string) => cases.find((item) => item.id === id),
    [cases],
  );

  const noteForCase = useCallback(
    (caseId: string) => notes.find((note) => note.caseId === caseId),
    [notes],
  );

  const eventsForCase = useCallback(
    (caseId: string) =>
      events
        .filter((event) => event.caseId === caseId)
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()),
    [events],
  );

  const addPatient = useCallback((input: NewPatientInput): Patient => {
    const patient: Patient = {
      ...input,
      id: nextId("PT-", patients.map((item) => item.id)),
      documents: [],
      updatedAt: new Date().toISOString(),
    };
    setPatients((current) => [patient, ...current]);
    return patient;
  }, [patients]);

  const updatePatient = useCallback((id: string, patch: Partial<Patient>) => {
    setPatients((current) =>
      current.map((patient) =>
        patient.id === id
          ? { ...patient, ...patch, updatedAt: new Date().toISOString() }
          : patient,
      ),
    );
  }, []);

  const addCase = useCallback((input: NewCaseInput): SurgicalCase => {
    const surgicalCase: SurgicalCase = {
      ...input,
      plannedInstruments: input.plannedInstruments ?? [],
      plannedMedicines: input.plannedMedicines ?? [],
      plannedImplants: input.plannedImplants ?? [],
      id: nextId("CASE-", cases.map((item) => item.id)),
      status: "scheduled",
      checklist: CHECKLIST_TEMPLATE.map((item) => ({ ...item, completed: false })),
      createdAt: new Date().toISOString(),
    };
    setCases((current) => [surgicalCase, ...current]);
    return surgicalCase;
  }, [cases]);

  const updateCase = useCallback((id: string, patch: Partial<SurgicalCase>) => {
    setCases((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }, []);

  const toggleChecklistItem = useCallback((caseId: string, itemId: string) => {
    setCases((current) =>
      current.map((item) =>
        item.id === caseId
          ? {
              ...item,
              checklist: item.checklist.map((check) =>
                check.id === itemId ? { ...check, completed: !check.completed } : check,
              ),
            }
          : item,
      ),
    );
  }, []);

  const addEventInternal = useCallback((input: NewEventInput): SurgicalEvent => {
    const event: SurgicalEvent = {
      ...input,
      id: nextId("EV-", events.map((item) => item.id)),
      patientId:
        cases.find((item) => item.id === input.caseId)?.patientId ??
        events.find((item) => item.caseId === input.caseId)?.patientId ??
        "",
      timestamp: new Date().toISOString(),
      status: input.source === "manual" ? "confirmed" : "pending",
      verifiedBy: input.source === "manual" ? SESSION_USER.name : undefined,
      verifiedAt: input.source === "manual" ? new Date().toISOString() : undefined,
    };
    setEvents((current) => [event, ...current]);
    return event;
  }, [cases, events]);

  const startSession = useCallback((caseId: string) => {
    const startedAt = new Date().toISOString();
    setCases((current) =>
      current.map((item) =>
        item.id === caseId
          ? { ...item, status: "in_progress", startedAt, endedAt: undefined }
          : item,
      ),
    );
    setRooms((current) =>
      current.map((room) =>
        room.currentCaseId === caseId ? { ...room, status: "in_use" } : room,
      ),
    );
    addEventInternal({
      caseId,
      description: "Surgical session started",
      category: "milestone",
      source: "manual",
      confidence: 1,
    });
  }, [addEventInternal]);

  const endSession = useCallback((caseId: string) => {
    setCases((current) =>
      current.map((item) =>
        item.id === caseId
          ? { ...item, status: "completed", endedAt: new Date().toISOString() }
          : item,
      ),
    );
    setRooms((current) =>
      current.map((room) =>
        room.currentCaseId === caseId ? { ...room, status: "cleaning", currentCaseId: undefined } : room,
      ),
    );
    addEventInternal({
      caseId,
      description: "Surgical session ended",
      category: "milestone",
      source: "manual",
      confidence: 1,
    });
  }, [addEventInternal]);

  const setEventStatus = useCallback((eventId: string, status: EventStatus) => {
    setEvents((current) =>
      current.map((event) =>
        event.id === eventId
          ? {
              ...event,
              status,
              verifiedBy: status === "pending" ? undefined : SESSION_USER.name,
              verifiedAt: status === "pending" ? undefined : new Date().toISOString(),
            }
          : event,
      ),
    );
  }, []);

  const updateEvent = useCallback((eventId: string, patch: Partial<SurgicalEvent>) => {
    setEvents((current) =>
      current.map((event) => (event.id === eventId ? { ...event, ...patch } : event)),
    );
  }, []);

  const ensureNote = useCallback(
    (caseId: string): OperativeNote | undefined => {
      const existing = notes.find((note) => note.caseId === caseId);
      if (existing) return existing;
      const surgicalCase = cases.find((item) => item.id === caseId);
      if (!surgicalCase) return undefined;
      const patient = patients.find((item) => item.id === surgicalCase.patientId);
      const note: OperativeNote = {
        id: nextId("NOTE-", notes.map((item) => item.id)),
        caseId,
        patientId: surgicalCase.patientId,
        status: "draft",
        updatedAt: new Date().toISOString(),
        sections: [
          {
            id: "s1",
            title: "Patient information",
            content: patient
              ? `${patient.name}, ${patient.gender.toLowerCase()}, blood group ${patient.bloodGroup}. Patient ID ${patient.id}.`
              : "",
          },
          {
            id: "s2",
            title: "Procedure details",
            content: `${surgicalCase.procedure}. Scheduled ${new Date(surgicalCase.scheduledAt).toLocaleString("en-GB")}.`,
          },
          {
            id: "s3",
            title: "Surgical team",
            content: surgicalCase.team
              .map((member) => `${member.role}: ${member.name}`)
              .join(". "),
          },
          { id: "s4", title: "Pre-operative diagnosis", content: "" },
          { id: "s5", title: "Post-operative diagnosis", content: "" },
          { id: "s6", title: "Procedure summary", content: "" },
          {
            id: "s7",
            title: "Instruments and implants",
            content: [
              surgicalCase.plannedInstruments.length
                ? `Instruments: ${surgicalCase.plannedInstruments.join(", ")}.`
                : "",
              surgicalCase.plannedImplants.length
                ? `Implants: ${surgicalCase.plannedImplants.join(", ")}.`
                : "",
            ]
              .filter(Boolean)
              .join(" "),
          },
          {
            id: "s8",
            title: "Medication records",
            content: surgicalCase.plannedMedicines.length
              ? surgicalCase.plannedMedicines.join(", ")
              : "",
          },
          { id: "s9", title: "Important surgical events", content: "" },
          { id: "s10", title: "Complications", content: "" },
          { id: "s11", title: "Post-operative notes", content: "" },
        ],
      };
      setNotes((current) =>
        current.some((item) => item.caseId === caseId) ? current : [note, ...current],
      );
      return note;
    },
    [cases, notes, patients],
  );

  const updateNoteSection = useCallback(
    (noteId: string, sectionId: string, content: string) => {
      setNotes((current) =>
        current.map((note) =>
          note.id === noteId
            ? {
                ...note,
                sections: note.sections.map((section) =>
                  section.id === sectionId ? { ...section, content } : section,
                ),
                updatedAt: new Date().toISOString(),
              }
            : note,
        ),
      );
    },
    [],
  );

  const setNoteStatus = useCallback((noteId: string, status: DocumentationStatus) => {
    setNotes((current) =>
      current.map((note) =>
        note.id === noteId
          ? {
              ...note,
              status,
              updatedAt: new Date().toISOString(),
              submittedAt: status === "in_review" ? new Date().toISOString() : note.submittedAt,
              approvedBy: status === "approved" ? SESSION_USER.name : note.approvedBy,
              approvedAt: status === "approved" ? new Date().toISOString() : note.approvedAt,
            }
          : note,
      ),
    );
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((current) =>
      current.map((item) => (item.id === id ? { ...item, read: true } : item)),
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((current) => current.map((item) => ({ ...item, read: true })));
  }, []);

  const resetDemoData = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
    setPatients(seedPatients);
    setCases(seedCases);
    setEvents(seedEvents);
    setNotes(seedNotes);
    setNotifications(seedNotifications);
    setRooms(seedRooms);
  }, []);

  const value = useMemo<AppDataValue>(
    () => ({
      hydrated,
      user: SESSION_USER,
      patients,
      cases,
      events,
      notes,
      notifications,
      rooms,
      addPatient,
      updatePatient,
      addCase,
      updateCase,
      toggleChecklistItem,
      startSession,
      endSession,
      addEvent: addEventInternal,
      setEventStatus,
      updateEvent,
      ensureNote,
      updateNoteSection,
      setNoteStatus,
      markNotificationRead,
      markAllNotificationsRead,
      resetDemoData,
      patientById,
      caseById,
      noteForCase,
      eventsForCase,
    }),
    [
      hydrated,
      patients,
      cases,
      events,
      notes,
      notifications,
      rooms,
      addPatient,
      updatePatient,
      addCase,
      updateCase,
      toggleChecklistItem,
      startSession,
      endSession,
      addEventInternal,
      setEventStatus,
      updateEvent,
      ensureNote,
      updateNoteSection,
      setNoteStatus,
      markNotificationRead,
      markAllNotificationsRead,
      resetDemoData,
      patientById,
      caseById,
      noteForCase,
      eventsForCase,
    ],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataValue {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error("useAppData must be used inside AppDataProvider");
  }
  return context;
}
