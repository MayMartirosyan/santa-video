import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';

const FeedbackSchema = z.object({
  name: z.string().trim().min(2, 'Как к вам обращаться?').max(60),
  email: z.string().trim().email('Некорректный e-mail'),
  message: z.string().trim().min(5, 'Напишите пару слов').max(2000),
});

const router = Router();

router.post('/', async (req, res, next) => {
  try {
    const parsed = FeedbackSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'validation', issues: parsed.error.flatten().fieldErrors });
    }
    const { name, email, message } = parsed.data;
    await query('INSERT INTO feedback (name, email, message) VALUES ($1,$2,$3)', [name, email, message]);
    // TODO: отправить уведомление в Telegram / на почту менеджеру
    res.status(201).json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default router;
