"use client";

import { startTransition, useActionState } from "react";
import type { FormState } from "@/lib/actions";

/** Submits through onSubmit, because React clears `action` forms even when the server returns an error. */
export function useFormAction(action: (state: FormState, form: FormData) => Promise<FormState>) {
  const [state, dispatch, pending] = useActionState(action, {});
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    const form = new FormData(e.currentTarget, submitter);
    startTransition(() => dispatch(form));
  }
  return { error: state.error, onSubmit, pending };
}
