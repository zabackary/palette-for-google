import { type Site, onHost } from "./site";

export const account: Site = {
  name: "Google Account",
  owns: onHost("myaccount.google.com"),
};
