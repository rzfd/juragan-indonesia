// Pengirim email. Mode 'console' TIDAK mengirim apa pun: tautan hanya dicetak di log server.
import nodemailer from 'nodemailer';

export function createMailer(mailCfg, log) {
  if (mailCfg.mode === 'memory') {
    const outbox = [];
    return { mode: 'memory', outbox, async send(msg) { outbox.push(msg); } };
  }
  if (mailCfg.mode === 'console') {
    return {
      mode: 'console',
      async send(msg) {
        log.warn({ to: msg.to, subject: msg.subject, link: msg.link },
          'MAIL_MODE=console: email TIDAK dikirim. Salin tautan ini secara manual (khusus pengembangan).');
      },
    };
  }
  const transport = nodemailer.createTransport({
    host: mailCfg.smtp.host,
    port: mailCfg.smtp.port,
    secure: mailCfg.smtp.secure,
    auth: mailCfg.smtp.user ? { user: mailCfg.smtp.user, pass: mailCfg.smtp.pass } : undefined,
  });
  return {
    mode: 'smtp',
    async send(msg) {
      await transport.sendMail({ from: mailCfg.from, to: msg.to, subject: msg.subject, text: msg.text });
    },
  };
}

export function verifyEmailMessage({ to, username, link }) {
  return {
    to, link,
    subject: 'Konfirmasi email akun Juragan Indonesia',
    text: `Halo ${username},\n\nKonfirmasi email kamu dengan membuka tautan berikut (berlaku 24 jam):\n${link}\n\nKalau kamu tidak mendaftar, abaikan email ini.\n`,
  };
}

export function resetPasswordMessage({ to, username, link }) {
  return {
    to, link,
    subject: 'Reset password Juragan Indonesia',
    text: `Halo ${username},\n\nBuka tautan berikut untuk membuat password baru (berlaku 1 jam):\n${link}\n\nKalau kamu tidak meminta reset, abaikan email ini. Password lama tetap berlaku.\n`,
  };
}
