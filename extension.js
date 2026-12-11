import GLib from 'gi://GLib';
import Clutter from 'gi://Clutter';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const MASK = Clutter.ModifierType.MOD1_MASK; // левый Alt (правый переназначен на AltGr)
const POLL_MS = 20;
const DUMMY_KEY = 0x1008FF48;                // XF86Launch8, против меню по одиночному Alt

export default class DockGhost extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._ghost = false;
        this._altDown = false;
        this._downAt = 0;
        this._saved = new Map();

        const seat = Clutter.get_default_backend().get_default_seat();
        this._vdev = seat.create_virtual_device(Clutter.InputDeviceType.KEYBOARD_DEVICE);

        this._sigs = [
            this._settings.connect('changed::ghost-opacity', () => {
                if (this._ghost)
                    this._easeDocks(this._ghostOpacity());
            }),
            this._settings.connect('changed::mode', () => {
                // при смене режима сбрасываем состояние, если Alt сейчас не зажат
                if (!this._altDown)
                    this._setGhost(false);
            }),
        ];

        this._id = GLib.timeout_add(GLib.PRIORITY_DEFAULT, POLL_MS, () => {
            const [, , mods] = global.get_pointer();
            const down = (mods & MASK) !== 0;
            if (down !== this._altDown) {
                this._altDown = down;
                this._onAlt(down);
            }
            return GLib.SOURCE_CONTINUE;
        });
    }

    disable() {
        if (this._id) GLib.source_remove(this._id);
        this._id = null;
        for (const s of this._sigs ?? []) this._settings.disconnect(s);
        this._sigs = null;
        this._setGhost(false);
        this._vdev = null;
        this._saved = null;
        this._settings = null;
    }

    _ghostOpacity() {
        return Math.round(this._settings.get_int('ghost-opacity') * 255 / 100);
    }

    _onAlt(down) {
        const toggle = this._settings.get_string('mode') === 'toggle';
        if (down) {
            this._downAt = GLib.get_monotonic_time(); // микросекунды
            this._pokeDummyKey();
            if (!toggle)
                this._setGhost(true);
        } else if (toggle) {
            const heldMs = (GLib.get_monotonic_time() - this._downAt) / 1000;
            if (heldMs <= this._settings.get_int('tap-timeout'))
                this._setGhost(!this._ghost);
        } else {
            this._setGhost(false);
        }
    }

    _setGhost(on) {
        if (on === this._ghost) return;
        this._ghost = on;
        this._apply(on);
    }

    _docks() {
        const found = [];
        const walk = a => {
            if (a.name === 'dashtodockContainer' ||
                a.constructor.name.includes('DockedDash')) {
                found.push(a);
                return;
            }
            for (const c of a.get_children()) walk(c);
        };
        walk(Main.layoutManager.uiGroup);
        return found;
    }

    _walk(actor, fn) {
        fn(actor);
        for (const child of actor.get_children()) this._walk(child, fn);
    }

    _easeDocks(opacity) {
        for (const dock of this._docks())
            dock.ease({opacity, duration: 120});
    }

    _pokeDummyKey() {
        try {
            const t = GLib.get_monotonic_time();
            this._vdev.notify_keyval(t, DUMMY_KEY, Clutter.KeyState.PRESSED);
            this._vdev.notify_keyval(t + 1000, DUMMY_KEY, Clutter.KeyState.RELEASED);
        } catch (e) {
            console.log(`dock-ghost: dummy key failed: ${e}`);
        }
    }

    _apply(on) {
        for (const dock of this._docks()) {
            if (on) {
                this._walk(dock, a => {
                    this._saved.set(a, a.reactive);
                    a.reactive = false;
                });
                dock.ease({opacity: this._ghostOpacity(), duration: 120});
            } else {
                dock.ease({opacity: 255, duration: 120});
                for (const [a, r] of this._saved) {
                    try { a.reactive = r; } catch (_) {}
                }
                this._saved.clear();
            }
        }
    }
}
