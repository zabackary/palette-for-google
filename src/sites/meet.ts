import { type Site, onHost } from "./site";

export const meet: Site = {
  name: "Meet",
  owns: onHost("meet.google.com"),
};
