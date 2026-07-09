'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useApiMutation } from '@/hooks/useApi';
import { useToast } from '@/components/ui/use-toast';
import type { Ticket, TicketSeverity } from '@logicalis/shared-types';

const SEVERITY_LABEL: Record<TicketSeverity, string> = {
  P1: 'P1 · 紧急（业务中断）',
  P2: 'P2 · 高（主要功能受影响）',
  P3: 'P3 · 中（次要功能受影响）',
  P4: 'P4 · 低（咨询 / 优化建议）',
};

const SEVERITY_DESCRIPTION: Record<TicketSeverity, string> = {
  P1: '我们将立即响应，目标 1 小时内联系您。',
  P2: '工作时间 4 小时内响应。',
  P3: '工作时间 1 个工作日内响应。',
  P4: '1–3 个工作日内响应。',
};

const schema = z.object({
  subject: z
    .string()
    .min(5, '请至少输入 5 个字符')
    .max(200, '标题请控制在 200 字以内'),
  description: z
    .string()
    .min(10, '请详细描述您遇到的问题（至少 10 个字符）')
    .max(5000, '描述请控制在 5000 字以内'),
  severity: z.enum(['P1', 'P2', 'P3', 'P4']),
  contactName: z.string().max(100).optional().or(z.literal('')),
  contactPhone: z.string().max(50).optional().or(z.literal('')),
  contactEmail: z.string().email('邮箱格式不正确').optional().or(z.literal('')),
});

export type TicketFormValues = z.infer<typeof schema>;

interface TicketFormProps {
  /** When editing, prefill and patch instead of create. */
  defaultValues?: Partial<TicketFormValues>;
  ticketId?: string;
  onSuccess?: (ticket: Ticket) => void;
}

export function TicketForm({
  defaultValues,
  ticketId,
  onSuccess,
}: TicketFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const isEdit = Boolean(ticketId);

  const form = useForm<TicketFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      subject: defaultValues?.subject ?? '',
      description: defaultValues?.description ?? '',
      severity: defaultValues?.severity ?? 'P3',
      contactName: defaultValues?.contactName ?? '',
      contactPhone: defaultValues?.contactPhone ?? '',
      contactEmail: defaultValues?.contactEmail ?? '',
    },
  });

  const severity = form.watch('severity');

  const mutation = useApiMutation<TicketFormValues, Ticket>(
    isEdit ? `/portal/tickets/${ticketId}` : '/portal/tickets',
    isEdit ? 'PUT' : 'POST',
    {
      onSuccess: (ticket) => {
        toast({
          title: isEdit ? '工单已更新' : '工单已提交',
          description: `编号 ${ticket.code}，我们会尽快与您联系。`,
        });
        onSuccess?.(ticket);
        router.push(`/tickets/${ticket.id}`);
        router.refresh();
      },
      onError: (err) => {
        toast({
          title: '提交失败',
          description: err.message,
          variant: 'destructive',
        });
      },
    },
  );

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        className="space-y-6"
      >
        <FormField
          control={form.control}
          name="subject"
          render={({ field }) => (
            <FormItem>
              <FormLabel>问题标题</FormLabel>
              <FormControl>
                <Input
                  placeholder="例如：核心交换机无法远程登录"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                一句话概括您遇到的问题。
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>详细描述</FormLabel>
              <FormControl>
                <Textarea
                  rows={6}
                  placeholder="请描述：什么时间开始出现？影响了哪些业务？您已经尝试过哪些操作？"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="severity"
          render={({ field }) => (
            <FormItem>
              <FormLabel>紧急程度</FormLabel>
              <Select
                onValueChange={field.onChange}
                value={field.value}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="选择紧急程度" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {(['P1', 'P2', 'P3', 'P4'] as const).map((s) => (
                    <SelectItem key={s} value={s}>
                      {SEVERITY_LABEL[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormDescription>
                {SEVERITY_DESCRIPTION[severity]}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <FormField
            control={form.control}
            name="contactName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>联系人</FormLabel>
                <FormControl>
                  <Input placeholder="您的姓名" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="contactPhone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>联系电话</FormLabel>
                <FormControl>
                  <Input placeholder="例如：13800138000" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="contactEmail"
            render={({ field }) => (
              <FormItem>
                <FormLabel>联系邮箱</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    placeholder="例如：you@example.com"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex justify-end gap-2 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={mutation.isPending}
          >
            取消
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending && (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}
            {isEdit ? '保存修改' : '提交工单'}
          </Button>
        </div>
      </form>
    </Form>
  );
}