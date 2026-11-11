export function isPeopleQueryValid(value: string) {
  const length = value.trim().length;
  return length >= 2 && length <= 80;
}
export function peopleSearchQuery(value: string) {
  if (!isPeopleQueryValid(value))
    throw new Error(
      "Enter between 2 and 80 characters to search public profiles.",
    );
  return value.trim();
}
