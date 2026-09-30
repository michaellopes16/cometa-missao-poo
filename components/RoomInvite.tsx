'use client';

import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Maximize2, QrCode } from 'lucide-react';
import { roomInviteUrl, roomProjectionPath } from '@/lib/room-invite';
import { useI18n } from './LanguageProvider';

export function useRoomInvite(code: string | null) {
  const [origin, setOrigin] = useState('');
  useEffect(() => { setOrigin(window.location.origin); }, []);
  return code && origin ? roomInviteUrl(origin, code) : '';
}

export function InviteQr({ url, size = 184 }: { url: string; size?: number }) {
  const { t } = useI18n();
  return <div className="invite-qr">
    {url ? <QRCodeSVG value={url} size={size} marginSize={4} level="M"
      bgColor="#ffffff" fgColor="#0b1325" role="img"
      title={t('QR Code para entrar nesta sala')} aria-label={t('QR Code para entrar nesta sala')} />
      : <span role="status">{t('Preparando QR Code...')}</span>}
  </div>;
}

export function CopyInvite({ url, code }: { url: string; code: string }) {
  const { t } = useI18n();
  const [notice, setNotice] = useState('');
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  async function copy(kind: 'code' | 'link') {
    try {
      await navigator.clipboard.writeText(kind === 'code' ? code : url);
      setCopied(kind);
      setNotice(kind === 'code' ? 'Código copiado.' : 'Link do convite copiado.');
    } catch {
      setCopied(null);
      setNotice('Não foi possível copiar automaticamente. Selecione o código ou o link e copie.');
    }
  }
  return <div className="invite-copy">
    <div className="invite-actions">
      <button type="button" className="button ghost" onClick={() => copy('code')}>
        {copied === 'code' ? <Check size={17}/> : <Copy size={17}/>} {t('Copiar código')}
      </button>
      <button type="button" className="button ghost" disabled={!url} onClick={() => copy('link')}>
        {copied === 'link' ? <Check size={17}/> : <Copy size={17}/>} {t('Copiar link')}
      </button>
    </div>
    {notice && <p role="status" className="invite-notice">{t(notice)}</p>}
  </div>;
}

export default function RoomInvite({ code }: { code: string }) {
  const { t } = useI18n();
  const url = useRoomInvite(code);
  return <section className="room-invite-card" aria-label={t('Convidar alunos')}>
    <InviteQr url={url}/>
    <div className="room-invite-details">
      <div className="eyebrow"><QrCode size={16}/> {t('CONVITE DA TURMA')}</div>
      <h2>{t('Entre pelo QR Code ou pelo código da sala')}</h2>
      <p>{t('Leia o QR Code com a câmera do celular. A sala já estará preenchida; informe seu nome e escolha seu explorador.')}</p>
      <div className="invite-code-row"><span>{t('Código da sala')}</span><strong>{code}</strong></div>
      {url && <a className="invite-link" href={url}>{url}</a>}
      <div className="invite-actions">
        <a className="button primary" href={roomProjectionPath(code)}><Maximize2 size={18}/>{t('Exibir em tela grande')}</a>
        <CopyInvite code={code} url={url}/>
      </div>
    </div>
  </section>;
}
