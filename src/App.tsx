import { useEffect } from "react";
import { Creator } from "./ui/Creator";
import { Dialogs } from "./ui/Dialogs";
import { Hidden } from "./ui/Hidden";
import { IconLibrary } from "./ui/IconLibrary";
import { Landing } from "./ui/Landing";
import { Player } from "./ui/Player";
import { Topbar } from "./ui/Topbar";
import { boot } from "./app/boot";

/**
 * React renders the static markup once. The game engine in src/engine and src/app then drives it
 * imperatively (Ghost Lens pointer tracking, scene animation) so React never re-renders over it.
 */
export function App() {
  useEffect(boot, []);
  return (
    <>
      <IconLibrary />
      <Topbar />
      <Landing />
      <Player />
      <Creator />
      <Dialogs />
      <Hidden />
    </>
  );
}
