# Focus Shield iOS

Aplicativo de controle de uso do **Instagram nativo no iOS** (React Native + Expo + TypeScript), projetado para eliminar o uso impulsivo combinando:
1. **Camada 1 (App)**: barreira de fricção de 15s, seleção de motivo, cronômetro de janela (5/10/15 min), Pomodoro e métricas offline (`AsyncStorage`).
2. **Camada 2 (iOS Nativo)**: Modo de Foco **"Acesso Liberado"** + 2 automações no app **Atalhos** (guia interativo integrado na aba **Configuração iOS**).

---

## 1. Testar localmente no Linux Mint

Pré-requisitos: Node.js (v20+) e o app **Expo Go** instalado no iPhone 13 (mesma rede Wi-Fi).

```bash
# Instalar dependências
npm install

# Validar tipagem TypeScript
npm run typecheck

# Iniciar servidor de desenvolvimento Expo
npx expo start
```

Escaneie o QR Code exibido no terminal com a câmera do iPhone 13 para abrir no Expo Go.

---

## 2. Gerar o arquivo `.ipa` na nuvem (sem Mac)

1. Crie um repositório no GitHub e envie o projeto:
   ```bash
   git init
   git add .
   git commit -m "feat: Focus Shield iOS"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/focus-shield.git
   git push -u origin main
   ```
2. No GitHub, acesse a aba **Actions**.
3. Selecione o workflow **Build iOS (.ipa unsigned)** (ele inicia automaticamente no push na `main` ou via **Run workflow**).
4. Ao finalizar, baixe o artefato **`FocusShield-iOS-unsigned`** e extraia o arquivo `FocusShield-unsigned.ipa`.

---

## 3. Instalar o `.ipa` no iPhone 13 pelo Windows 10

Compatível com **conta Apple gratuita** (sem entitlements privados).

### Opção A — Sideloadly
1. Instale no Windows 10 o **iTunes** (instalador direto da Apple, não da Microsoft Store), o **iCloud** e o **Sideloadly**.
2. Conecte o iPhone 13 via cabo USB e toque em **Confiar** no aparelho.
3. Abra o Sideloadly, arraste `FocusShield-unsigned.ipa`, informe seu Apple ID gratuito e clique em **Start**.
4. No iPhone 13:
   - Acesse **Ajustes > Geral > Gestão de VPN e Dispositivos** e toque em **Confiar** no seu Apple ID.
   - Se solicitado (iOS 16+), ative **Ajustes > Privacidade e Segurança > Modo Desenvolvedor**.

### Opção B — AltStore
1. Instale o **AltServer** no Windows 10 e instale a **AltStore** no iPhone 13.
2. Envie o `FocusShield-unsigned.ipa` para o iPhone e abra-o pela AltStore (permite renovação via Wi-Fi com o PC ligado na mesma rede).

> **Nota sobre conta Apple gratuita:** aplicativos instalados via Sideloadly/AltStore precisam ser reassinados a cada **7 dias**. Reinstale por cima sem desinstalar o app para preservar suas tarefas, sessões e métricas locais.

---

## 4. Configurar as automações no iPhone 13

Após instalar, abra o **Focus Shield** no iPhone, acesse a aba **Configuração iOS** e siga o checklist de 3 passos para criar o Modo de Foco **"Acesso Liberado"** e as 2 automações no app **Atalhos**.
