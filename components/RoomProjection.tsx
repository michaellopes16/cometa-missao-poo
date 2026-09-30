'use client';

import { ArrowLeft, Rocket } from 'lucide-react';
import LanguageSelector from './LanguageSelector';
import { useI18n } from './LanguageProvider';
import { CopyInvite, InviteQr, useRoomInvite } from './RoomInvite';

export default function RoomProjection({ code }: { code: string | null }) {
  const { t } = useI18n();
  const url = useRoomInvite(code);
  return <div className="room-projection">
    <header className="projection-header">
      <a className="brand" href="/"><Rocket/><span>Missão COMETA<small>{t('JOGO DE CONHECIMENTO · BETA')}</small></span></a>
      <div className="projection-controls"><LanguageSelector/><a className="button ghost" href={code ? `/?sala=${code}` : '/'}><ArrowLeft size={18}/>{t('Voltar à sala')}</a></div>
    </header>
    {code ? <main className="projection-main">
      <section className="projection-code">
        <div className="eyebrow">{t('SUA TURMA. SUA MISSÃO.')}</div>
        <h1>{t('Código da sala')}</h1>
        <strong className="projection-digits" aria-label={t('Código da sala')}>{code}</strong>
        <p>{t('Escaneie o QR Code ou digite este código no jogo.')}</p>
        <CopyInvite code={code} url={url}/>
      </section>
      <section className="projection-scan" aria-label={t('Entrar pelo QR Code')}>
        <InviteQr url={url} size={400}/>
        <h2>{t('Aponte a câmera e entre na missão')}</h2>
        <p>{t('A sala já estará preenchida. Digite seu nome e escolha seu explorador.')}</p>
      </section>
      <div className="projection-link"><span>{t('Link para entrar na sala')}</span><a href={url || undefined}>{url || t('Preparando QR Code...')}</a></div>
    </main> : <main className="projection-invalid"><h1>{t('Convite inválido')}</h1><p>{t('Confira o código da sala com o professor.')}</p><a className="button primary" href="/">{t('Voltar ao jogo')}</a></main>}
    <footer>{t('Um código para até 40 alunos em oito arenas.')}</footer>
  </div>;
}
