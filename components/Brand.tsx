'use client';
import {useI18n} from './LanguageProvider';
export default function Brand(){const {t}=useI18n();return <a className="brand" href="/" aria-label={t('Missão COMETA início')}><img src="/brand/icon-192.png" width="52" height="52" alt=""/><span>Missão COMETA<small>{t('JOGO DE CONHECIMENTO · BETA')}</small></span></a>;}
