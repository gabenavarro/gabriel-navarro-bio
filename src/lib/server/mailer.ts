import nodemailer from 'nodemailer';

export interface ConfirmationEmailParams {
	to: string;
	confirmUrl: string;
	unsubscribeUrl: string;
}

export interface BuiltEmail {
	subject: string;
	text: string;
	html: string;
	headers: Record<string, string>;
}

export interface SmtpConfig {
	host: string;
	port: number;
	user: string;
	pass: string;
	from: string;
}

export type MailSender = (params: ConfirmationEmailParams) => Promise<void>;

let testSender: MailSender | null = null;

function escapeHtml(str: string): string {
	return str
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

export function isSmtpConfigured(): boolean {
	return Boolean(process.env.SMTP_PASS?.trim());
}

export function getSmtpConfig(): SmtpConfig | null {
	const pass = process.env.SMTP_PASS?.trim();
	if (!pass) return null;

	const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
	const rawPort = Number(process.env.SMTP_PORT?.trim() || '587');
	const port = Number.isFinite(rawPort) && rawPort > 0 ? rawPort : 587;
	const user = process.env.SMTP_USER?.trim() || 'gchinonavarro@gmail.com';
	const from = process.env.SMTP_FROM?.trim() || `Gabriel Navarro <${user}>`;

	return { host, port, user, pass, from };
}

export function buildConfirmationEmail({
	confirmUrl,
	unsubscribeUrl
}: ConfirmationEmailParams): BuiltEmail {
	const subject = 'Confirm your subscription to Gabriel Navarro';
	const headers = {
		'List-Unsubscribe': `<${unsubscribeUrl}>`,
		'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
	};

	const text = [
		'Confirm your subscription to Gabriel Navarro.',
		'',
		'You requested email updates when new essays and tooling notes are published on gabriel.navarro.bio.',
		'',
		`Confirm your email address (link expires in 48 hours): ${confirmUrl}`,
		'',
		'If you did not request this subscription, you can ignore this message.',
		'',
		`Unsubscribe at any time: ${unsubscribeUrl}`
	].join('\n');

	const safeConfirmUrl = escapeHtml(confirmUrl);
	const safeUnsubscribeUrl = escapeHtml(unsubscribeUrl);

	const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px 16px;background-color:#faf8f5;color:#1c1917;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:560px;margin:0 auto;background-color:#ffffff;border:1px solid #e7e2da;border-radius:8px;padding:32px;">
    <tr>
      <td>
        <p style="margin:0 0 12px;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#78716c;">GABRIEL NAVARRO</p>
        <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;font-weight:700;color:#1c1917;">Confirm your subscription</h1>
        <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#44403c;">You asked to receive occasional email updates when new essays on computational biology, genomic foundation models, and local-first AI systems are published on gabriel.navarro.bio.</p>
        <p style="margin:0 0 24px;">
          <a href="${safeConfirmUrl}" style="display:inline-block;padding:12px 20px;background-color:#c85a32;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;border-radius:6px;">Confirm subscription</a>
        </p>
        <p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:#78716c;">This link expires in 48 hours. If the button does not work, copy and paste this URL into your browser:</p>
        <p style="margin:0 0 24px;font-size:12px;line-height:1.5;word-break:break-all;color:#57534e;">${safeConfirmUrl}</p>
        <hr style="border:none;border-top:1px solid #e7e2da;margin:24px 0;" />
        <p style="margin:0;font-size:12px;line-height:1.5;color:#78716c;">If you did not request this email, you can safely ignore it or <a href="${safeUnsubscribeUrl}" style="color:#c85a32;text-decoration:underline;">unsubscribe here</a>.</p>
      </td>
    </tr>
  </table>
</body>
</html>`;

	return { subject, text, html, headers };
}

export async function sendConfirmationEmail(params: ConfirmationEmailParams): Promise<void> {
	if (testSender) {
		await testSender(params);
		return;
	}

	const config = getSmtpConfig();
	if (!config) {
		throw new Error('SMTP_PASS is not configured');
	}

	const { subject, text, html, headers } = buildConfirmationEmail(params);
	const transporter = nodemailer.createTransport({
		host: config.host,
		port: config.port,
		secure: config.port === 465,
		requireTLS: config.port === 587,
		auth: {
			user: config.user,
			pass: config.pass
		},
		connectionTimeout: 10_000,
		greetingTimeout: 10_000,
		socketTimeout: 15_000
	});

	try {
		await transporter.sendMail({
			from: config.from,
			to: params.to,
			subject,
			text,
			html,
			headers
		});
	} finally {
		transporter.close();
	}
}

export function setMailSenderForTest(sender: MailSender | null): void {
	testSender = sender;
}
