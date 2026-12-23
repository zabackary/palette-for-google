import { type Site, onHost } from "./site";

export const translate: Site = {
  name: "Translate",
  owns: onHost("translate.google.com"),
  variables: false,
};
