import { always, type Site, onHost } from "./site";

export const tasks: Site = {
  name: "Tasks",
  owns: onHost("tasks.google.com"),
  isPanel: always,
};
