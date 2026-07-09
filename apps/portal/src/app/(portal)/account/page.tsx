import { auth, currentUser } from '@clerk/nextjs/server';
import { UserProfile } from '@clerk/nextjs';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

export const metadata = { title: '账户' };

export default async function AccountPage() {
  const session = await auth();
  const user = await currentUser();

  return (
    <div className="space-y-6">
      <PageHeader
        title="账户设置"
        description="管理您的联系方式与登录偏好。"
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">基本信息</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Field
              label="姓名"
              value={user?.fullName ?? user?.firstName ?? '—'}
            />
            <Field
              label="邮箱"
              value={user?.primaryEmailAddress?.emailAddress ?? '—'}
            />
            <Field
              label="手机"
              value={user?.primaryPhoneNumber?.phoneNumber ?? '未绑定'}
            />
            <Field label="用户 ID" value={session.userId ?? '—'} mono />
          </div>
        </CardContent>
      </Card>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">登录与安全</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-muted-foreground">
            通过 Clerk 托管的账户中心修改密码、开启双因素认证、查看登录设备等。
          </p>
          <div className="rounded-md border">
            <UserProfile
              appearance={{
                elements: {
                  rootBox: 'w-full',
                  card: 'shadow-none border-0',
                },
              }}
              routing="hash"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={mono ? 'font-mono text-sm' : 'text-sm font-medium'}>
        {value}
      </p>
    </div>
  );
}