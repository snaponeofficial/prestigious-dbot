import { createCanvas, loadImage } from '@napi-rs/canvas';

function fitText(ctx, text, maxWidth, baseSize) {
  let size = baseSize;
  do {
    ctx.font = `700 ${size}px "Segoe UI", "Arial"`;
    size -= 2;
  } while (ctx.measureText(text).width > maxWidth && size > 16);
  return size;
}

export async function buildWelcomeCard({ guildName, member, imageUrl }) {
  const width = 1280;
  const height = 720;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  // Background
  if (imageUrl) {
    try {
      const bg = await loadImage(imageUrl);
      ctx.drawImage(bg, 0, 0, width, height);
    } catch {
      ctx.fillStyle = '#111111';
      ctx.fillRect(0, 0, width, height);
    }
  } else {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#1f2937');
    gradient.addColorStop(1, '#0f172a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  // Overlay
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 0, width, height);

  // Avatar
  const avatarURL = member.displayAvatarURL({ extension: 'png', size: 512 });
  try {
    const avatar = await loadImage(avatarURL);
    const size = 220;
    const x = width / 2 - size / 2;
    const y = 260;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2, true);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(avatar, x, y, size, size);
    ctx.restore();
    // Outline
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2 + 3, 0, Math.PI * 2, true);
    ctx.stroke();

    // Username below avatar
    const mention = member.user.tag;
    ctx.fillStyle = '#f8fafc';
    const mentionSize = fitText(ctx, mention, width - 200, 42);
    ctx.font = `700 ${mentionSize}px "Segoe UI", "Arial"`;
    ctx.textAlign = 'center';
    ctx.fillText(mention, x + size / 2, y + size + 60);
  } catch {
    // ignore avatar load failure
  }

  return canvas.toBuffer('image/png');
}
