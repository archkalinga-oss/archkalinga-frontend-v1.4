export const dependencyRelationships = ["FS", "SS", "FF", "SF"] as const;
export type DependencyRelationship = (typeof dependencyRelationships)[number];
