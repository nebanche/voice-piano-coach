export function silence() {
  window.speechSynthesis?.cancel();
}
export function speak(text: string) {
  if (!window.speechSynthesis) return;
  silence();
  const msg = new SpeechSynthesisUtterance(text);
  msg.lang = "en-US";
  msg.rate = 0.96;
  const english = speechSynthesis
    .getVoices()
    .filter((v) => v.lang.startsWith("en"));
  msg.voice =
    english.find((v) => /Natural|Samantha|Google US|Premium/.test(v.name)) ??
    english[0] ??
    null;
  speechSynthesis.speak(msg);
}
export function listen(
  receive: (text: string) => void,
  end: () => void,
  error: () => void,
) {
  const api = window as any;
  const Speech = api.SpeechRecognition || api.webkitSpeechRecognition;
  if (!Speech) {
    error();
    return;
  }
  const recognition = new Speech();
  recognition.lang = "en-US";
  recognition.onresult = (event: any) =>
    receive(event.results[0][0].transcript);
  recognition.onend = end;
  recognition.onerror = error;
  recognition.start();
  return () => recognition.abort();
}
