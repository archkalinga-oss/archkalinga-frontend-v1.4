/** Programmatic scope changes honor the same editor guard as navigation links. */
export function canLeaveTaskForm() {
  return window.dispatchEvent(
    new Event("task-form:before-navigation", { cancelable: true }),
  );
}
