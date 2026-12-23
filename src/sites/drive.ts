import { type Site, onHost } from "./site";

export const drive: Site = {
  name: "Drive",
  owns: onHost("drive.google.com"),
};
