"use client";

import { useActionState } from "react";
import { addStaffAction, updateStaffAction } from "@/app/admin/actions";
import { ActionForm, FormMessages, SubmitButton, inputClass, labelClass } from "@/components/admin/forms";

export function AddStaffForm() {
  return (
    <ActionForm action={addStaffAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className={labelClass}>
            Name
          </label>
          <input id="name" name="name" required maxLength={80} className={inputClass} />
        </div>
        <div>
          <label htmlFor="email" className={labelClass}>
            Email
          </label>
          <input id="email" name="email" type="email" required maxLength={254} className={inputClass} />
        </div>
      </div>
      <fieldset>
        <legend className={labelClass}>Role</legend>
        <div className="space-y-2 text-[14px]">
          <label className="flex items-start gap-2">
            <input type="radio" name="role" value="frontdesk" defaultChecked className="mt-1 size-4 accent-forest" />
            <span>
              <b>Front desk</b>: bookings and payments, no money totals or team settings.
            </span>
          </label>
          <label className="flex items-start gap-2">
            <input type="radio" name="role" value="owner" className="mt-1 size-4 accent-forest" />
            <span>
              <b>Owner</b>: everything, including totals and the team.
            </span>
          </label>
        </div>
      </fieldset>
      <SubmitButton>Add Team Member</SubmitButton>
    </ActionForm>
  );
}

export function StaffControls({ id, role, active, isMe }: { id: number; role: "owner" | "frontdesk"; active: boolean; isMe: boolean }) {
  const [state, action] = useActionState(updateStaffAction, {});
  return (
    <div>
      <form action={action} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="id" value={id} />
        {active && (
          <>
            <label className="sr-only" htmlFor={`role-${id}`}>
              Role
            </label>
            <select id={`role-${id}`} name="role" defaultValue={role} className={`${inputClass} w-auto py-2`}>
              <option value="frontdesk">Front desk</option>
              <option value="owner">Owner</option>
            </select>
            <SubmitButton variant="quiet" name="intent" value="role" className="min-h-10 px-3">
              Save role
            </SubmitButton>
            {!isMe && (
              <SubmitButton variant="quiet" name="intent" value="reset" className="min-h-10 px-3">
                New password
              </SubmitButton>
            )}
          </>
        )}
        {!isMe &&
          (active ? (
            <SubmitButton variant="danger" name="intent" value="deactivate" className="min-h-10 px-3">
              Turn off access
            </SubmitButton>
          ) : (
            <SubmitButton variant="quiet" name="intent" value="activate" className="min-h-10 px-3">
              Turn access back on
            </SubmitButton>
          ))}
      </form>
      <FormMessages state={state} />
    </div>
  );
}
