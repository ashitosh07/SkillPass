'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useCategories, useServices } from '@/lib/hooks';
import type { Address, BookingView } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export default function BookPage() {
  const params = useParams<{ workerId: string }>();
  const workerId = params.workerId;
  const router = useRouter();
  const { user, loading } = useAuth();

  const { data: categories } = useCategories();
  const [categorySlug, setCategorySlug] = useState<string | undefined>();
  const { data: services } = useServices(categorySlug);
  const [serviceId, setServiceId] = useState<string | undefined>();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState<string | undefined>();
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('Pune');
  const [pincode, setPincode] = useState('');
  const [notes, setNotes] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  useEffect(() => {
    if (categories?.length && !categorySlug) setCategorySlug(categories[0].slug);
  }, [categories, categorySlug]);

  useEffect(() => {
    if (services?.length) setServiceId(services[0].id);
  }, [services]);

  useEffect(() => {
    if (!user) return;
    api
      .get<Address[]>('/customers/me/addresses')
      .then((list) => {
        setAddresses(list);
        if (list[0]) setAddressId(list[0].id);
      })
      .catch(() => undefined);
  }, [user]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      let finalAddressId = addressId;
      if (!finalAddressId) {
        const created = await api.post<Address>('/customers/me/addresses', {
          label: 'Home',
          line1,
          city,
          pincode,
          lat: 18.521,
          lng: 73.857,
        });
        finalAddressId = created.id;
      }
      const created = await api.post<BookingView>('/bookings', {
        serviceId,
        addressId: finalAddressId,
        workerId,
        notes: notes || undefined,
      });
      router.push(`/bookings/${created.id}?role=customer`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create the booking.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container max-w-lg py-8">
      <Card>
        <CardHeader>
          <CardTitle>Book a service</CardTitle>
          <p className="text-sm text-muted-foreground">Pick a service and where you need it.</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <Field label="Category">
              <Select value={categorySlug ?? ''} onChange={(v) => setCategorySlug(v)}>
                {categories?.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Service">
              <Select value={serviceId ?? ''} onChange={(v) => setServiceId(v)}>
                {services?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>

            {addresses.length > 0 ? (
              <Field label="Address">
                <Select value={addressId ?? ''} onChange={(v) => setAddressId(v)}>
                  {addresses.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label} — {a.line1}, {a.city}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : (
              <div className="space-y-3 rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">Add an address</p>
                <Input placeholder="Address line" value={line1} onChange={(e) => setLine1(e.target.value)} required />
                <div className="flex gap-2">
                  <Input placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} required />
                  <Input placeholder="Pincode" value={pincode} onChange={(e) => setPincode(e.target.value)} required />
                </div>
              </div>
            )}

            <Field label="Notes (optional)">
              <Input placeholder="e.g. Ceiling fan not working" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>

            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button className="w-full" disabled={busy || !serviceId}>
              {busy ? 'Booking…' : 'Confirm booking'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

function Select({
  value,
  onChange,
  children,
}: {
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </select>
  );
}
