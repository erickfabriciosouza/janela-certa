// Envio de e-mail com nodemailer.
// Com SMTP_HOST definido, envia de verdade. Sem ele, o e-mail é mostrado no console,
// o que basta para desenvolver e testar sem configurar um servidor de e-mail.

const nodemailer = require('nodemailer');

let transportador = null;

function smtpConfigurado() {
  return Boolean(process.env.SMTP_HOST);
}

function obterTransportador() {
  if (transportador) return transportador;

  if (smtpConfigurado()) {
    const porta = Number(process.env.SMTP_PORT) || 587;
    transportador = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: porta,
      secure: porta === 465,
      auth: { user: process.env.SMTP_USUARIO, pass: process.env.SMTP_SENHA },
    });
  } else {
    transportador = nodemailer.createTransport({ jsonTransport: true });
  }
  return transportador;
}

async function enviarEmail({ para, assunto, texto, html }) {
  const mensagem = {
    from: process.env.EMAIL_REMETENTE || 'Janela Certa <nao-responda@janelacerta.local>',
    to: para,
    subject: assunto,
    text: texto,
    html,
  };

  const info = await obterTransportador().sendMail(mensagem);

  if (!smtpConfigurado()) {
    console.log('\n===== E-MAIL (modo console: SMTP_HOST não configurado) =====');
    console.log(`Para: ${para}\nAssunto: ${assunto}\n\n${texto}`);
    console.log('============================================================\n');
  }
  return { enviadoDeVerdade: smtpConfigurado(), id: info.messageId };
}

module.exports = { enviarEmail, smtpConfigurado };
