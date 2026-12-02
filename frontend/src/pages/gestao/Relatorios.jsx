import { useEffect, useState } from 'react';
import Aviso from '../../components/Aviso';
import Tabela from '../../components/Tabela';
import CartaoIndicador from '../../components/CartaoIndicador';
import GraficoBarras from '../../components/GraficoBarras';
import { api } from '../../services/api';
import { ESTADOS, TIPOS, baixarCSV, dataHora, hojeISO, mesAtual, minutos } from '../../utils/formatar';

const COLUNAS_TIPO = [
  { campo: 'tipo', titulo: 'Tipo', render: (l) => <b style={{ color: TIPOS[l.tipo].cor }}>{l.tipo}</b> },
  { campo: 'descricao', titulo: 'Descrição' },
  { campo: 'emitidas', titulo: 'Emitidas', alinhar: 'right' },
  { campo: 'atendidas', titulo: 'Atendidas', alinhar: 'right' },
  { campo: 'naoCompareceu', titulo: 'Não compareceram', alinhar: 'right' },
  { campo: 'descartadas', titulo: 'Descartadas (fim do dia)', alinhar: 'right' },
  { campo: 'tmAtendimento', titulo: 'TM atendimento', alinhar: 'right', render: (l) => minutos(l.tmAtendimento), csv: (l) => l.tmAtendimento ?? '' },
  { campo: 'tmReferencia', titulo: 'TM referência', alinhar: 'right', render: (l) => minutos(l.tmReferencia) },
  { campo: 'tmEspera', titulo: 'Espera média', alinhar: 'right', render: (l) => minutos(l.tmEspera), csv: (l) => l.tmEspera ?? '' },
];

const COLUNAS_DETALHADO = [
  { campo: 'numero', titulo: 'Senha' },
  { campo: 'tipo', titulo: 'Tipo' },
  { campo: 'emitidaEm', titulo: 'Emissão', render: (l) => dataHora(l.emitidaEm, { segundos: true }) },
  { campo: 'atendimentoEm', titulo: 'Atendimento', render: (l) => dataHora(l.atendimentoEm, { segundos: true }) },
  { campo: 'guiche', titulo: 'Guichê', alinhar: 'center' },
  { campo: 'estado', titulo: 'Situação', render: (l) => `${ESTADOS[l.estado]}${l.simulada ? ' (sim.)' : ''}` },
];

const COLUNAS_AUDITORIA = [
  { campo: 'atendente', titulo: 'Atendente' },
  { campo: 'guiche', titulo: 'Guichê', alinhar: 'center' },
  { campo: 'numero', titulo: 'Senha' },
  { campo: 'chamada1Em', titulo: '1ª chamada', render: (l) => dataHora(l.chamada1Em, { segundos: true }) },
  { campo: 'chamada2Em', titulo: '2ª chamada', render: (l) => dataHora(l.chamada2Em, { segundos: true }) },
  { campo: 'inicioEm', titulo: 'Início', render: (l) => dataHora(l.inicioEm, { segundos: true }) },
  { campo: 'fimEm', titulo: 'Fim', render: (l) => dataHora(l.fimEm, { segundos: true }) },
  { campo: 'estado', titulo: 'Situação', render: (l) => ESTADOS[l.estado] },
];

const COLUNAS_ATENDENTES = [
  { campo: 'nome', titulo: 'Atendente' },
  { campo: 'chamadas', titulo: 'Senhas chamadas', alinhar: 'right' },
  { campo: 'atendidas', titulo: 'Atendidas', alinhar: 'right' },
  { campo: 'naoCompareceu', titulo: 'Não compareceram', alinhar: 'right' },
  { campo: 'tmAtendimento', titulo: 'TM', alinhar: 'right', render: (l) => minutos(l.tmAtendimento) },
  { campo: 'pctDentroMeta', titulo: 'Dentro da meta de TM', alinhar: 'right', render: (l) => (l.pctDentroMeta === null ? '—' : `${l.pctDentroMeta}%`) },
  { campo: 'tempoTotalMin', titulo: 'Tempo total', alinhar: 'right', render: (l) => minutos(l.tempoTotalMin) },
];

const COLUNAS_GUICHES = [
  { campo: 'guiche', titulo: 'Guichê', alinhar: 'center' },
  { campo: 'atendidas', titulo: 'Atendidas', alinhar: 'right' },
  { campo: 'naoCompareceu', titulo: 'Não compareceram', alinhar: 'right' },
  { campo: 'tmAtendimento', titulo: 'TM', alinhar: 'right', render: (l) => minutos(l.tmAtendimento) },
];

function Secao({ titulo, children, aoExportar }) {
  return (
    <section className="cartao relatorio__secao">
      <div className="relatorio__secao-topo">
        <h3>{titulo}</h3>
        {aoExportar && <button type="button" className="botao botao--fantasma nao-imprimir" onClick={aoExportar}>Exportar CSV</button>}
      </div>
      {children}
    </section>
  );
}

/** Relatorios diario e mensal + indicadores de desempenho. */
export default function Relatorios() {
  const [filtro, setFiltro] = useState({ tipo: 'diario', data: hojeISO(), mes: mesAtual() });
  const [relatorio, setRelatorio] = useState(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function gerar(e) {
    e?.preventDefault();
    setCarregando(true);
    setErro('');
    try {
      const parametros = filtro.tipo === 'diario' ? { tipo: 'diario', data: filtro.data } : { tipo: 'mensal', mes: filtro.mes };
      setRelatorio(await api.relatorio(parametros));
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  // gera o relatorio do dia ao abrir a aba
  useEffect(() => { gerar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const sufixo = relatorio ? relatorio.periodo.rotulo.replace(/\//g, '-') : '';
  const exportar = (nome, colunas, linhas) => () => baixarCSV(`${nome}_${sufixo}.csv`, colunas, linhas);
  const t = relatorio?.totais;
  const ind = relatorio?.desempenho.indicadores;
  const mensal = relatorio?.periodo.tipo === 'mensal';

  return (
    <div className="relatorio">
      <form className="cartao formulario formulario--linha nao-imprimir" onSubmit={gerar}>
        <fieldset className="alternador">
          <legend className="sr-only">Período</legend>
          {['diario', 'mensal'].map((tipo) => (
            <label key={tipo} className={filtro.tipo === tipo ? 'ativo' : ''}>
              <input type="radio" name="tipo" value={tipo} checked={filtro.tipo === tipo}
                onChange={() => setFiltro({ ...filtro, tipo })} />
              {tipo === 'diario' ? 'Diário' : 'Mensal'}
            </label>
          ))}
        </fieldset>
        {filtro.tipo === 'diario'
          ? <label>Dia<input type="date" value={filtro.data} onChange={(e) => setFiltro({ ...filtro, data: e.target.value })} required /></label>
          : <label>Mês<input type="month" value={filtro.mes} onChange={(e) => setFiltro({ ...filtro, mes: e.target.value })} required /></label>}
        <button type="submit" className="botao botao--primario" disabled={carregando}>{carregando ? 'Gerando...' : 'Gerar relatório'}</button>
        {relatorio && <button type="button" className="botao botao--secundario" onClick={() => window.print()}>Imprimir / PDF</button>}
      </form>
      <Aviso tipo="erro">{erro}</Aviso>

      {relatorio && (
        <>
          <h2 className="relatorio__titulo">
            Relatório {mensal ? 'mensal' : 'diário'} — {relatorio.periodo.rotulo}
            <small>Gerado em {dataHora(relatorio.geradoEm)}</small>
          </h2>

          <div className="indicadores">
            <CartaoIndicador titulo="Senhas emitidas" valor={t.emitidas} />
            <CartaoIndicador titulo="Senhas atendidas" valor={t.atendidas} cor="var(--cor-sucesso)"
              detalhe={t.emitidas ? `${Math.round((t.atendidas / t.emitidas) * 100)}% das emitidas` : ''} />
            <CartaoIndicador titulo="Não atendidas" valor={t.naoAtendidas} cor="var(--cor-perigo)"
              detalhe={`${t.naoCompareceu} não compareceram · ${t.descartadas} descartadas`} />
            <CartaoIndicador titulo="TM de atendimento" valor={minutos(t.tmAtendimentoGeral)} cor="var(--cor-se)" />
            <CartaoIndicador titulo="Espera média" valor={minutos(ind.tmEsperaGeral)} cor="var(--cor-sp)" />
            <CartaoIndicador titulo="Dentro da meta de TM" valor={ind.pctDentroMetaTM === null ? '—' : `${ind.pctDentroMetaTM}%`}
              detalhe="TM ≤ referência + 20%" />
          </div>

          <Secao titulo="Quantitativo e TM por prioridade" aoExportar={exportar('por_prioridade', COLUNAS_TIPO, relatorio.porTipo)}>
            <Tabela colunas={COLUNAS_TIPO} linhas={relatorio.porTipo} chave="tipo" />
          </Secao>

          <Secao titulo={mensal ? 'Senhas por dia' : 'Senhas por hora'}>
            <GraficoBarras
              titulo={mensal ? 'Emitidas x atendidas por dia' : 'Emitidas x atendidas por hora'}
              dados={(mensal ? relatorio.desempenho.porDia.map((d) => ({ rotulo: d.dia.slice(8), valores: d }))
                : relatorio.desempenho.porHora.map((h) => ({ rotulo: h.hora, valores: h })))}
              series={[{ chave: 'emitidas', nome: 'Emitidas', cor: 'var(--cor-primaria)' }, { chave: 'atendidas', nome: 'Atendidas', cor: 'var(--cor-sucesso)' }]}
            />
          </Secao>

          <Secao titulo="Desempenho por atendente" aoExportar={exportar('desempenho_atendentes', COLUNAS_ATENDENTES, relatorio.desempenho.atendentes)}>
            <Tabela colunas={COLUNAS_ATENDENTES} linhas={relatorio.desempenho.atendentes} vazio="Nenhum atendimento no período." />
            <p className="texto-suave">
              Indicadores: TM por atendente, % de atendimentos dentro da meta (TM ≤ referência do tipo + 20%),
              taxa de não comparecimento ({ind.taxaNaoComparecimento ?? '—'}%)
              {ind.atendimentosPorHora !== null && ` e produtividade de ${ind.atendimentosPorHora} atendimentos/hora`}.
            </p>
          </Secao>

          <Secao titulo="Desempenho por guichê" aoExportar={exportar('desempenho_guiches', COLUNAS_GUICHES, relatorio.desempenho.guiches)}>
            <Tabela colunas={COLUNAS_GUICHES} linhas={relatorio.desempenho.guiches} chave="guiche" vazio="Nenhum atendimento no período." />
          </Secao>

          <Secao titulo="Relatório detalhado das senhas" aoExportar={exportar('senhas_detalhado', COLUNAS_DETALHADO, relatorio.detalhado)}>
            <Tabela colunas={COLUNAS_DETALHADO} linhas={relatorio.detalhado} chave="numero" vazio="Nenhuma senha emitida no período." />
          </Secao>

          <Secao titulo="Relatório de auditoria" aoExportar={exportar('auditoria', COLUNAS_AUDITORIA, relatorio.auditoria)}>
            <Tabela colunas={COLUNAS_AUDITORIA} linhas={relatorio.auditoria} chave="numero" vazio="Nenhuma chamada no período." />
          </Secao>
        </>
      )}
    </div>
  );
}
