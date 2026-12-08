import { z } from 'zod';

const usernameSchema = z
  .string({ required_error: 'Username is required.' })
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9_]{3,32}$/,
    'Username must be 3-32 characters using only lowercase letters, numbers, or underscores.',
  );

const fullNameSchema = z
  .string({ required_error: 'Full name is required.' })
  .trim()
  .min(1, 'Full name must be between 1 and 80 characters.')
  .max(80, 'Full name must be between 1 and 80 characters.');

const passwordSchema = z
  .string({ required_error: 'Password is required.' })
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password cannot exceed 128 characters.');

function extractIsChild(input) {
  if (typeof input?.isChild === 'boolean') return input.isChild;
  if (typeof input?.is_child === 'boolean') return input.is_child;
  if (input?.participant_type === 'child') return true;
  return false;
}

export const loginSchema = z.object({
  username: usernameSchema,
  password: z
    .string({ required_error: 'Password is required.' })
    .min(1, 'Password is required.')
    .max(128, 'Password cannot exceed 128 characters.'),
});

export const bootstrapAdminSchema = z
  .object({
    full_name: z.string().optional(),
    fullName: z.string().optional(),
    username: usernameSchema,
    password: passwordSchema,
    participant_type: z.enum(['adult', 'child']).optional(),
    isChild: z.boolean().optional(),
    is_child: z.boolean().optional(),
  })
  .transform((val, ctx) => {
    const rawName = val.full_name ?? val.fullName;
    const parsedName = fullNameSchema.safeParse(rawName);
    if (!parsedName.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: parsedName.error.issues[0]?.message || 'Invalid full name.',
        path: ['full_name'],
      });
      return z.NEVER;
    }
    return {
      fullName: parsedName.data,
      username: val.username,
      password: val.password,
      isChild: extractIsChild(val),
    };
  });

export const createParticipantSchema = z
  .object({
    full_name: z.string().optional(),
    fullName: z.string().optional(),
    username: usernameSchema,
    password: passwordSchema,
    participant_type: z.enum(['adult', 'child']).optional(),
    isChild: z.boolean().optional(),
    is_child: z.boolean().optional(),
    role: z.enum(['admin', 'member']).optional().default('member'),
  })
  .transform((val, ctx) => {
    const rawName = val.full_name ?? val.fullName;
    const parsedName = fullNameSchema.safeParse(rawName);
    if (!parsedName.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: parsedName.error.issues[0]?.message || 'Invalid full name.',
        path: ['full_name'],
      });
      return z.NEVER;
    }
    return {
      fullName: parsedName.data,
      username: val.username,
      password: val.password,
      isChild: extractIsChild(val),
      role: val.role,
    };
  });

export const updateParticipantSchema = z
  .object({
    full_name: z.string().optional(),
    fullName: z.string().optional(),
    username: usernameSchema,
    participant_type: z.enum(['adult', 'child']).optional(),
    isChild: z.boolean().optional(),
    is_child: z.boolean().optional(),
    role: z.enum(['admin', 'member']).optional().default('member'),
  })
  .transform((val, ctx) => {
    const rawName = val.full_name ?? val.fullName;
    const parsedName = fullNameSchema.safeParse(rawName);
    if (!parsedName.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: parsedName.error.issues[0]?.message || 'Invalid full name.',
        path: ['full_name'],
      });
      return z.NEVER;
    }
    return {
      fullName: parsedName.data,
      username: val.username,
      isChild: extractIsChild(val),
      role: val.role,
    };
  });

export const resetPasswordSchema = z
  .object({
    new_password: z.string().optional(),
    password: z.string().optional(),
  })
  .transform((val, ctx) => {
    const raw = val.new_password ?? val.password;
    const parsed = passwordSchema.safeParse(raw);
    if (!parsed.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: parsed.error.issues[0]?.message || 'Invalid password.',
        path: ['new_password'],
      });
      return z.NEVER;
    }
    return { newPassword: parsed.data };
  });

export const toggleStatusSchema = z
  .object({
    account_status: z.enum(['active', 'disabled']).optional(),
    accountStatus: z.enum(['active', 'disabled']).optional(),
  })
  .transform((val, ctx) => {
    const status = val.account_status ?? val.accountStatus;
    if (!status) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'account_status must be either "active" or "disabled".',
        path: ['account_status'],
      });
      return z.NEVER;
    }
    return { accountStatus: status };
  });

export const updateEventSchema = z
  .object({
    event_name: z.string().optional(),
    eventName: z.string().optional(),
    gift_budget_min: z.coerce.number().optional(),
    giftBudgetMin: z.coerce.number().optional(),
    gift_budget_max: z.coerce.number().optional(),
    giftBudgetMax: z.coerce.number().optional(),
    event_date: z.union([z.string(), z.date(), z.null()]).optional(),
    eventDate: z.union([z.string(), z.date(), z.null()]).optional(),
    venue: z.string().optional(),
    target_participants: z.coerce.number().int().optional(),
    targetParticipants: z.coerce.number().int().optional(),
  })
  .transform((val, ctx) => {
    const eventName = String(val.event_name ?? val.eventName ?? '').trim();
    const giftBudgetMin = val.gift_budget_min ?? val.giftBudgetMin;
    const giftBudgetMax = val.gift_budget_max ?? val.giftBudgetMax;
    const rawDate = val.event_date !== undefined ? val.event_date : val.eventDate;
    const venue = String(val.venue ?? '').trim();
    const targetParticipants = val.target_participants ?? val.targetParticipants;

    if (eventName.length < 1 || eventName.length > 120) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Event name must be between 1 and 120 characters.',
        path: ['event_name'],
      });
      return z.NEVER;
    }
    if (!Number.isFinite(giftBudgetMin) || giftBudgetMin < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Minimum budget must be 0 or greater.',
        path: ['gift_budget_min'],
      });
      return z.NEVER;
    }
    if (!Number.isFinite(giftBudgetMax) || giftBudgetMax < giftBudgetMin) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Maximum budget must be greater than or equal to minimum budget.',
        path: ['gift_budget_max'],
      });
      return z.NEVER;
    }
    if (venue.length < 1 || venue.length > 200) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Venue must be between 1 and 200 characters.',
        path: ['venue'],
      });
      return z.NEVER;
    }
    if (!Number.isInteger(targetParticipants) || targetParticipants < 2 || targetParticipants > 500) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Target participants must be between 2 and 500.',
        path: ['target_participants'],
      });
      return z.NEVER;
    }

    let parsedDate = null;
    if (rawDate !== null && rawDate !== undefined && rawDate !== '') {
      const d = new Date(rawDate);
      if (Number.isNaN(d.getTime())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Invalid event date.',
          path: ['event_date'],
        });
        return z.NEVER;
      }
      parsedDate = d;
    }

    return {
      eventName,
      giftBudgetMin,
      giftBudgetMax,
      eventDate: parsedDate,
      venue,
      targetParticipants,
    };
  });
