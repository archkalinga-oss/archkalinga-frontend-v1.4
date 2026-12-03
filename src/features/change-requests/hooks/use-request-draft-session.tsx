"use client";
import {
  createContext,
  useContext,
  useState,
  useRef,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
  type RefObject,
} from "react";
import type { RequestCommand } from "../utils/request-workflow";
type CommandDraft = {
  action: RequestCommand["action"] | "";
  reason: string;
  revision?: number;
  notice: string;
  review: boolean;
};
type MessageDraft = { body: string; file?: File; editing?: string };
type DraftSession = {
  command: CommandDraft;
  setCommand: Dispatch<SetStateAction<CommandDraft>>;
  message: MessageDraft;
  setMessage: Dispatch<SetStateAction<MessageDraft>>;
  tab: string;
  setTab: Dispatch<SetStateAction<string>>;
  intent: RefObject<{ signature: string; body: RequestCommand } | undefined>;
};
const Context = createContext<DraftSession | null>(null);
export function RequestDraftSession({ children }: { children: ReactNode }) {
  const [command, setCommand] = useState<CommandDraft>({
    action: "",
    reason: "",
    notice: "",
    review: false,
  });
  const [message, setMessage] = useState<MessageDraft>({ body: "" });
  const [tab, setTab] = useState("Overview");
  const intent = useRef<{ signature: string; body: RequestCommand }>(undefined);
  return (
    <Context.Provider
      value={{ command, setCommand, message, setMessage, tab, setTab, intent }}
    >
      {children}
    </Context.Provider>
  );
}
export function useRequestDraftSession() {
  const value = useContext(Context);
  if (!value) throw new Error("Request draft session is required");
  return value;
}
