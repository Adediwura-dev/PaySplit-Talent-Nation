import { useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Select,
  Skeleton,
  SkeletonText,
  Spinner,
  useToast,
  ChevronRightIcon,
} from '@/components/ui'

/** Dev-only showcase of the design-system components. Not part of the production bundle. */
export default function UiGallery() {
  const [open, setOpen] = useState(false)
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)

  return (
    <main className="mx-auto max-w-5xl space-y-10 p-6 md:p-10">
      <header>
        <h1 className="text-display-sm font-semibold">UI components</h1>
        <p className="mt-2 text-gray-600">Design tokens and primitives, Phase 1.</p>
      </header>

      <Card as="section" aria-labelledby="g-colors">
        <CardHeader title={<span id="g-colors">Colours</span>} />
        <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-8">
          {[
            'bg-brand-50',
            'bg-brand-100',
            'bg-brand-300',
            'bg-brand-500',
            'bg-brand-600',
            'bg-brand-700',
            'bg-brand-800',
            'bg-primary',
            'bg-gray-50',
            'bg-gray-100',
            'bg-gray-200',
            'bg-gray-300',
            'bg-gray-500',
            'bg-gray-700',
            'bg-gray-850',
            'bg-gray-900',
            'bg-success-500',
            'bg-danger-500',
            'bg-warning-500',
            'bg-surface-subtle',
          ].map((c) => (
            <div key={c} className="text-center text-xs text-gray-600">
              <div className={`${c} h-10 rounded-md border border-gray-200`} />
              {c.replace('bg-', '')}
            </div>
          ))}
        </div>
      </Card>

      <Card as="section" aria-labelledby="g-buttons">
        <CardHeader title={<span id="g-buttons">Buttons</span>} />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button>Primary</Button>
          <Button size="lg">Large primary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="link" trailingIcon={<ChevronRightIcon size={16} />}>
            Skip step
          </Button>
          <Button disabled>Disabled</Button>
          <Button
            loading={loading}
            onClick={() => {
              setLoading(true)
              setTimeout(() => setLoading(false), 1500)
            }}
          >
            Submit
          </Button>
        </div>
      </Card>

      <Card as="section" aria-labelledby="g-forms">
        <CardHeader title={<span id="g-forms">Form fields</span>} />
        <form
          className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2"
          onSubmit={(e) => e.preventDefault()}
        >
          <Select
            label="Country"
            placeholder="Select country"
            options={[
              { value: 'NG', label: 'Nigeria' },
              { value: 'GH', label: 'Ghana' },
            ]}
            required
          />
          <Input label="Mobile Phone Number" leading="+234" placeholder="803 456 7890" type="tel" />
          <Input
            label="Bank Verification Number (BVN)"
            placeholder="e.g. 22234918239"
            hint="Dial *565*0# on your registered number to check your BVN."
          />
          <Input
            label="Monthly Salary Amount"
            leading="₦"
            defaultValue="850,000"
            error="Enter a whole naira amount."
          />
          <Input label="Disabled" size="md" disabled value="Not editable" readOnly />
          <Select
            label="Priority"
            size="md"
            options={[{ value: '10', label: '10' }]}
            defaultValue="10"
          />
        </form>
      </Card>

      <Card as="section" aria-labelledby="g-badges">
        <CardHeader title={<span id="g-badges">Badges</span>} />
        <div className="mt-4 flex flex-wrap gap-3">
          <Badge>Payroll Salary</Badge>
          <Badge variant="brand">Savings</Badge>
          <Badge variant="success" dot>
            Success
          </Badge>
          <Badge variant="danger" dot>
            Failed
          </Badge>
          <Badge variant="warning" dot>
            Processing
          </Badge>
          <Badge size="sm">Small</Badge>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card as="section" aria-labelledby="g-loading">
          <CardHeader title={<span id="g-loading">Loading</span>} />
          <div className="mt-4 flex items-center gap-6">
            <Spinner size="sm" />
            <Spinner />
            <Spinner size="lg" />
          </div>
          <div className="mt-4 space-y-3">
            <Skeleton className="h-8 w-1/2" />
            <SkeletonText />
          </div>
        </Card>
        <Card as="section" aria-labelledby="g-feedback">
          <CardHeader title={<span id="g-feedback">Feedback</span>} />
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              variant="secondary"
              onClick={() =>
                toast({
                  title: 'Rule saved',
                  description: 'Your split rule is active.',
                  variant: 'success',
                })
              }
            >
              Success toast
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                toast({
                  title: 'Transfer failed',
                  description: 'Please try again.',
                  variant: 'error',
                })
              }
            >
              Error toast
            </Button>
            <Button variant="secondary" onClick={() => setOpen(true)}>
              Open modal
            </Button>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card padding="none">
          <EmptyState
            title="No beneficiaries yet"
            description="Add someone to send part of your salary to."
            action={<Button>Add beneficiary</Button>}
          />
        </Card>
        <Card padding="none">
          <ErrorState onRetry={() => toast({ title: 'Retrying…' })} />
        </Card>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Configure your Salary Partitions"
        description="Complete 4 steps to activate automated payroll distribution."
        footer={
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" size="lg" onClick={() => setOpen(false)}>
              Skip
            </Button>
            <Button size="lg" onClick={() => setOpen(false)}>
              Next
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-5">
          <Input label="Employer" placeholder="Talent Nation" />
          <Input label="Monthly Salary Amount" leading="₦" placeholder="850,000" />
        </div>
      </Modal>
    </main>
  )
}
