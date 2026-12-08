export function Logo({
  loading,
  campusMark = false,
}: {
  loading?: "lazy";
  campusMark?: boolean;
}) {
  if (campusMark)
    return (
      <img
        className="campus-brand-logo"
        src="/images/CatNexusLogo2.png"
        srcSet="/images/CatNexusLogo2-small.png 144w, /images/CatNexusLogo2.png 1254w"
        sizes="68px"
        alt="CatNexus"
        loading={loading}
        width={1254}
        height={1254}
      />
    );

  return (
    <>
      <img
        className="brand-logo"
        src="/favicon.svg"
        alt=""
        loading={loading}
        width={41}
        height={41}
      />
      <span>CatCruxis</span>
    </>
  );
}
