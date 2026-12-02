export default function Logo({ tamanho = 36, comNome = true, claro = false }) {
  return (
    <span className={`logo ${claro ? 'logo--claro' : ''}`}>
      <img src="/logo.svg" alt="" width={tamanho} height={tamanho * 0.83} />
      {comNome && <span className="logo__nome">nassau<strong>Tickets</strong></span>}
    </span>
  );
}
