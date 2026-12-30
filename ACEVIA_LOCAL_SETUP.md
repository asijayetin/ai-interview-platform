# Acevia local setup

## Email

Edit `server/.env` in VS Code. The local sender is now set to `acevia.support@gmail.com`. The old SMTP password was cleared. Enable 2-Step Verification for the support Google account, then create an App Password at https://myaccount.google.com/apppasswords . See https://support.google.com/mail/answer/185833 .

Set `SMTP_PASS` to that app password locally. Never paste it into chat or commit it. The example is in `server/.env.providers.example`.

```dotenv
EMAIL_PROVIDER=smtp
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=acevia.support@gmail.com
SMTP_PASS=YOUR_NEW_APP_PASSWORD
SMTP_FROM=acevia.support@gmail.com
```

The support address is the sender. OTP and password-reset messages go to the requesting user's account email. To use Brevo instead, set `EMAIL_PROVIDER=brevo`, `BREVO_API_KEY` and `BREVO_FROM_EMAIL` to a sender verified in Brevo. Gmail app passwords do not work as Brevo API keys.

## Azure

In Foundry, open your deployed model and copy the Azure OpenAI endpoint, resource key and exact deployment name into `server/.env`. The project endpoint containing `/api/projects/` is unsuitable for this app's chat completions route. The endpoint can be the resource origin or end in `/openai/v1/`.

```dotenv
AZURE_FOUNDRY_ENDPOINT=https://YOUR-RESOURCE.openai.azure.com/openai/v1/
AZURE_FOUNDRY_API_KEY=YOUR_RESOURCE_KEY
AZURE_FOUNDRY_DEPLOYMENT=YOUR_EXACT_DEPLOYMENT_NAME
```

Use a chat-completions-capable deployment with available quota. See https://learn.microsoft.com/en-us/azure/foundry/openai/latest .

## PowerShell

From the project root, open the private file:

```powershell
code server/.env
node server/check-providers.js
# Optional: makes a small billable Azure request
node server/check-providers.js --azure-live
```

Restart both processes after editing environment variables:

```powershell
# Terminal 1
Set-Location "C:\Users\admin\Desktop\AI Interview Platform\server"
npm start
```

```powershell
# Terminal 2
Set-Location "C:\Users\admin\Desktop\AI Interview Platform\client"
npm run dev
```

Open the URL printed by Vite. The local setup uses `PORT=5001` in `server/.env` and `VITE_API_URL=http://127.0.0.1:5001` in `client/.env.local`. Keep these ports matched and restart Vite after changing them. Check `http://127.0.0.1:5001/api/health` to confirm the API is running. Test signup OTP, password recovery and a mock interview. For deployment, set the same server secrets in Render's Environment settings, use the deployed API URL for the client and redeploy. Do not put server keys in `VITE_` variables.

If any credentials were previously shared in screenshots or committed, rotate them at their providers and update the environment settings.
