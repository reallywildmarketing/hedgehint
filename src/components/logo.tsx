/** Wordmark. `brand/install_logo.py` adds the product's mark beside it. */
const mark = "/brand-mark.svg";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className={light ? "brand brand-light" : "brand"}>
      <img src={mark} alt="" width={32} height={32} />
      HedgeHint
    </span>
  );
}
