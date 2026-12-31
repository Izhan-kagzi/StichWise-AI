export default function Media({ m, controls = false, className = "" }) {
  return (m.type || "").startsWith("video/")
    ? <video className={"item-media " + className} src={m.url} controls={controls} autoPlay={!controls} muted loop playsInline aria-label={m.name} />
    : <img className={"item-media " + className} src={m.url} alt={m.name} />;
}
