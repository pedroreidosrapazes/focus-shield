# Instalação do Focus Shield no iPhone 13 via Cabo USB (Linux Mint)

Guia completo para compilar na nuvem pelo GitHub Actions e instalar o `FocusShield.ipa` no iPhone 13 diretamente do **Linux Mint** usando uma **conta Apple gratuita** e o **Impactor** (`claration/impactor`).

---

## 1. Preparar comunicação USB no Linux Mint

Abra o terminal no Linux Mint e instale o serviço `usbmuxd` e os utilitários `libimobiledevice`:

```bash
sudo apt update && sudo apt install -y usbmuxd libimobiledevice-utils
```

---

## 2. Baixar o `FocusShield.ipa` do GitHub Actions

1. Envie o projeto para o GitHub na branch `main` (ou execute manualmente em **Actions > Build FocusShield iOS (.ipa) > Run workflow**).
2. Aguarde a conclusão do workflow e abra a execução correspondente na aba **Actions**.
3. Na seção **Artifacts** (no final da página), baixe **`FocusShield.ipa`**.
4. Extraia o arquivo `.zip` baixado para obter o `FocusShield.ipa` (ex.: em `~/Downloads/FocusShield.ipa`).

---

## 3. Instalar o Impactor (`claration/impactor`) no Linux Mint

Escolha **uma** das duas opções abaixo:

### Opção A — AppImage (recomendado para uso direto)
1. Baixe a release `linux-x86_64` (arquivo `.AppImage`) no repositório oficial `claration/impactor` no GitHub Releases.
2. Dê permissão de execução no terminal e rode quando for instalar (seguindo a ordem da etapa 4 abaixo):
   ```bash
   chmod +x ~/Downloads/Impactor-linux-x86_64.AppImage
   ```
   *(Ajuste o nome do arquivo conforme a versão baixada.)*

### Opção B — Flatpak (`Flathub`)
```bash
flatpak install flathub dev.khcrysalis.PlumeImpactor
```

---

## 4. Ordem obrigatória de conexão USB e pareamento

> **Importante:** no Linux, conecte e pareie o iPhone 13 **antes** de abrir o Impactor, para que o `usbmuxd` já exponha o dispositivo corretamente.

1. **Conecte o iPhone 13** ao computador via cabo USB e **desbloqueie a tela** do aparelho.
2. Se aparecer o pop-up **"Confiar neste computador?"** no iPhone, toque em **Confiar** e digite seu código de acesso.
3. No terminal do Linux Mint, valide a detecção e o pareamento:
   ```bash
   idevice_id -l
   idevicepair pair
   ```
   - `idevice_id -l` deve imprimir o **UDID** do iPhone 13.
   - `idevicepair pair` deve retornar `SUCCESS: Paired with device ...`.
4. **Se o dispositivo não aparecer** (comum quando regras `udev` suspendem o serviço no Linux):
   ```bash
   sudo systemctl restart usbmuxd
   idevice_id -l
   idevicepair pair
   ```

---

## 5. Assinar e instalar o `FocusShield.ipa` via Impactor

1. Com o iPhone já conectado e pareado, abra o **Impactor**:
   - Se usou **AppImage**:
     ```bash
     ~/Downloads/Impactor-linux-x86_64.AppImage
     ```
   - Se usou **Flatpak**:
     ```bash
     flatpak run dev.khcrysalis.PlumeImpactor
     ```
2. Confirme que seu **iPhone 13** aparece selecionado como dispositivo de destino.
3. Selecione o arquivo **`FocusShield.ipa`** baixado do GitHub Actions.
4. Faça login com seu **Apple ID gratuito** (e código 2FA, se solicitado) para que o Impactor gere o certificado pessoal de 7 dias e assine o `.ipa`.
5. Inicie a instalação e aguarde a conclusão da transferência via USB.

---

## 6. Ativação no iPhone 13 (primeira instalação)

1. **Confiar no certificado de desenvolvedor**:
   - No iPhone 13, abra **Ajustes > Geral > VPN e Gerenciamento de Dispositivos**.
   - Em **App de Desenvolvedor**, toque no seu Apple ID e toque em **Confiar em "..."**.
2. **Habilitar o Modo de Desenvolvedor** (iOS 16+):
   - Abra **Ajustes > Privacidade e Segurança > Modo de Desenvolvedor**.
   - Ative a chave, confirme o reinício do iPhone e, após reiniciar, confirme novamente a ativação digitando o código do aparelho.
3. Abra o **Focus Shield** e acesse a aba **Configuração iOS** dentro do app para configurar o Modo de Foco **"Acesso Liberado"** e as 2 automações no app **Atalhos**.

---

## 7. Renovação a cada 7 dias (conta Apple gratuita)

Certificados gerados com conta Apple gratuita expiram após **7 dias** (o app para de abrir até ser reassinado). Para renovar sem perder nenhum dado:

1. Conecte o iPhone 13 via cabo USB e garanta o reconhecimento com `idevice_id -l` (se necessário, rode `sudo systemctl restart usbmuxd`).
2. Abra o **Impactor** após conectar o iPhone.
3. Reinstale o mesmo **`FocusShield.ipa`** por cima usando o mesmo Apple ID gratuito.

> **Importante:** **não desinstale** o Focus Shield do iPhone antes de renovar — instalar por cima preserva todas as suas tarefas, sessões e métricas armazenadas localmente no dispositivo.
