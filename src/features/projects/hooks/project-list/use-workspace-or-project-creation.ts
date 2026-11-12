"use client";
import { changeWorkspace } from "@/store/events";
import { useAppDispatch } from "@/store/hooks";
import { useRef, useState, type FormEvent } from "react";
import {
  createProjectSchema,
  createWorkspaceSchema,
} from "../../schemas/create-workspace-or-project.schema";
import {
  createProject,
  createWorkspace,
  loadWorkspaceProjects,
  loadWorkspaces,
} from "../../thunks/project-thunks";
export function useWorkspaceOrProjectCreation(
  workspaceId: string | undefined,
  onClose: () => void,
  onWorkspaceCreated?: () => void,
) {
  const dispatch = useAppDispatch();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [start, setStart] = useState("");
  const [finish, setFinish] = useState("");
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ message: string; uncertain: boolean }>();
  const active = useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (active.current || saved || error?.uncertain) return;
    if (workspaceId && step < 2) {
      setStep(step + 1);
      return;
    }
    const valid = workspaceId
      ? createProjectSchema.safeParse({ name, description, start, finish })
      : createWorkspaceSchema.safeParse({ name });
    if (!valid.success) {
      setError({ message: valid.error.issues[0].message, uncertain: false });
      return;
    }
    active.current = true;
    setPending(true);
    setError(undefined);
    try {
      if (workspaceId) {
        await dispatch(
          createProject({
            workspaceId,
            name: name.trim(),
            description,
            plannedStartDate: start || undefined,
            requiredFinishDate: finish || undefined,
          }),
        ).unwrap();
        void dispatch(loadWorkspaceProjects(workspaceId));
      } else {
        const workspace = await dispatch(createWorkspace(name.trim())).unwrap();
        dispatch(changeWorkspace(workspace.id));
        void dispatch(loadWorkspaces());
        onWorkspaceCreated?.();
      }
      setSaved(true);
      onClose();
    } catch (failure) {
      const code =
        typeof failure === "object" && failure !== null && "code" in failure
          ? String(failure.code)
          : "";
      setError({
        message:
          typeof failure === "object" &&
          failure !== null &&
          "message" in failure
            ? String(failure.message)
            : "The create result could not be confirmed",
        uncertain: !code || code === "REQUEST_FAILED" || /^HTTP_5/.test(code),
      });
    } finally {
      active.current = false;
      setPending(false);
    }
  }
  return {
    name,
    setName,
    description,
    setDescription,
    start,
    setStart,
    finish,
    setFinish,
    step,
    setStep,
    saved,
    submit,
    outcomeUnknown: error?.uncertain ?? false,
    mutation: {
      isPending: pending,
      isError: !!error,
      error: new Error(error?.message ?? ""),
    },
  };
}
