/** Фон всего сайта: «северное сияние» из размытых пятен + зерно */
export default function Background() {
  return (
    <div className="bg" aria-hidden="true">
      <div className="bg__aurora bg__aurora--1" />
      <div className="bg__aurora bg__aurora--2" />
      <div className="bg__aurora bg__aurora--3" />
      <div className="bg__grid" />
      <div className="bg__grain" />
    </div>
  );
}
