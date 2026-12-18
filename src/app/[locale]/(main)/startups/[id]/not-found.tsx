import { Scope } from '@/i18n/scope';
import { StartupDetailClient } from './startup-detail-client';

/**
 * Backend 404 bergan startap: javob HTTP 404 (200 + "topilmadi" matni
 * Google'da "Soft 404" bo'lardi), lekin ko'rinish — o'sha detal client'i.
 *
 * Sabab: SSR so'rovi TOKENSIZ. Yopiq (`visibility` ommaviy emas) startapni
 * backend mehmonga ataylab 404 deb qaytaradi, egasi va ruxsat berilganlar
 * esa uni o'z tokeni bilan ko'radi. Oddiy 404 sahifasi ularni o'z
 * startapidan to'sib qo'yardi; client esa qayta so'raydi: ruxsat bo'lsa —
 * startap, bo'lmasa — avvalgi "topilmadi" holati.
 */
export default function StartupNotFound() {
  return (
    <Scope name="startupDetail">
      <StartupDetailClient initialStartup={null} />
    </Scope>
  );
}
