export async function midiInput(
  devices: (ports: MIDIInput[]) => void,
  play: (n: number, on: boolean, v: number) => void,
  pedal: (on: boolean) => void,
) {
  if (!navigator.requestMIDIAccess)
    throw Error("Web MIDI unavailable. Try Chrome or Edge.");
  const access = await navigator.requestMIDIAccess();
  let ports: MIDIInput[] = [],
    id = "";
  function refresh() {
    ports.forEach((p) => (p.onmidimessage = null));
    ports = Array.from(access.inputs.values());
    const selected = ports.find((p) => p.id === id) ?? ports[0];
    if (selected) {
      id = selected.id;
      selected.onmidimessage = (e) => {
        if (!e.data) return;
        const [status, n, v] = e.data,
          type = status & 240;
        if (type === 144 || type === 128)
          play(n, type === 144 && v > 0, v / 127);
        if (type === 176 && n === 64) pedal(v >= 64);
      };
    }
    devices(ports);
  }
  access.onstatechange = refresh;
  refresh();
  return {
    select(value: string) {
      id = value;
      refresh();
    },
    stop() {
      access.onstatechange = null;
      ports.forEach((p) => (p.onmidimessage = null));
    },
  };
}
