# Dock Ghost

A GNOME Shell extension that makes your dock faint and click-through on demand, so you can keep it always visible and still reach whatever is underneath it.

Press or hold **Alt**: the dock fades to a configurable opacity and stops catching clicks. Release (or press again, in toggle mode) and it comes back.

Works with Ubuntu Dock and Dash to Dock.

## Features

- **Hold mode**: the dock is ghosted while Alt is held.
- **Toggle mode**: a quick Alt tap switches the dock between normal and ghost state. Only presses shorter than a configurable time count as a tap, so long holds are ignored.
- **Adjustable opacity** of the ghosted dock, from 0% (invisible) to 100% (no change).
- **No menu popups**: the extension sends a dummy key event (`XF86Launch8`) when Alt goes down, so applications such as browsers and IDEs don't open their menu bar on a lone Alt press.
- Settings are available from Extension Manager or `gnome-extensions prefs`.

## Requirements

- GNOME Shell on **Wayland**.
- Ubuntu Dock or Dash to Dock.
- For the best look, make the dock semi-transparent and let windows extend under it. Blur My Shell works, but a static blur mode hides what is under the dock; use a dynamic one.

## Compatibility

| GNOME Shell | Status |
|---|---|
| 46 | Developed and tested (Ubuntu, Wayland) |
| 47, 48, 49, 50 | Declared in `metadata.json` based on the GNOME porting guides; not tested |

If something breaks on a newer version, please open an issue and include the gnome-shell version.

## Installation

```bash
git clone https://github.com/esolment/dock-ghost.git ~/.local/share/gnome-shell/extensions/dock-ghost@local
glib-compile-schemas ~/.local/share/gnome-shell/extensions/dock-ghost@local/schemas/
```

Then log out and back in (required on Wayland for GNOME Shell to discover the new extension) and enable it:

```bash
gnome-extensions enable dock-ghost@local
```

## Settings

Open the extension's preferences in Extension Manager (gear icon), or run:

```bash
gnome-extensions prefs dock-ghost@local
```

| Setting | Description | Default |
|---|---|---|
| Mode | `Hold` (ghost while Alt is held) or `Toggle` (Alt tap switches state) | Hold |
| Dock opacity in ghost mode | 0–100 % | 6 % |
| Tap duration limit | Toggle mode only: maximum Alt press length that counts as a tap, 50–2000 ms | 300 ms |

## Notes and limitations

- **Which Alt.** The extension reacts to the `MOD1` modifier, which is both left and right Alt. To make only the left Alt trigger it, remap the right one to AltGr, for example by adding `lv3:ralt_switch` to your XKB options:
  ```bash
  gsettings get org.gnome.desktop.input-sources xkb-options
  gsettings set org.gnome.desktop.input-sources xkb-options "['lv3:ralt_switch']"
  ```
  (append to the existing list if it is not empty).
- **Key combinations.** Alt+Tab and other quick Alt combinations also toggle the dock, because the extension only sees the modifier state, not other keys.
- **Polling.** The modifier state is checked every 20 ms. This is cheap, but it is a timer that runs while the extension is enabled.
- **Dock lookup.** The dock is found by actor name (`dashtodockContainer` / `DockedDash`). If a future Ubuntu Dock release renames these, the extension will do nothing until the lookup is updated.
- **Dummy key.** If the menu bar still opens in some application on a lone Alt press, check with `wev` that `XF86Launch8` events arrive between the Alt press and release.

## Troubleshooting

Watch the shell log while reproducing the problem:

```bash
journalctl -f -o cat /usr/bin/gnome-shell
```

Check the extension state:

```bash
gnome-extensions info dock-ghost@local
```

To test without logging out, you can use a nested session. On GNOME 49 and newer:

```bash
dbus-run-session -- gnome-shell --devkit
```

## License

MIT. See [LICENSE](LICENSE).
