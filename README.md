# My Hub

Sistema pessoal de finanças, agenda, tarefas e notas. App **Android nativo** (Kotlin + Jetpack Compose),
com banco **SQLite** local: sem servidor, sem login, sem internet.

## Estrutura

```text
mobile/          Aplicativo Android (multi-módulo: core/* + feature/*)
```

Arquitetura, módulos, regras de negócio preservadas e limites: [`mobile/README.md`](mobile/README.md).

## Build

Requer o JDK do Android Studio (JBR 21) e o Android SDK 37.

```powershell
cd mobile
.\gradlew.bat assembleDebug
.\gradlew.bat :core:domain:testDebugUnitTest
```

O APK sai em `mobile/app/build/outputs/apk/debug/app-debug.apk`.

## Dados

Os dados ficam só no aparelho. **Desinstalar o app apaga tudo**: exporte um backup em
**Ajustes → Exportar backup completo** antes de trocar de celular. A restauração (e a importação dos
CSV das antigas planilhas do Google Sheets) fica em **Ajustes → Escolher arquivo CSV**, com upsert pelo
`ID` — reimportar não duplica.

> Versões anteriores (React Native/Expo e os apps Google Apps Script) estão no histórico do Git.
