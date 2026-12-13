import { useState } from 'react';
import { updateRestaurant } from '../../api/restaurant.js';
import Card from '../../components/ui/Card.jsx';
import Switch from '../../components/ui/Switch.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';

// Settings → the nightly report email (orders, money, unpaid, top dishes), sent at about
// 10:30 pm on days with orders. On by default; the owner can switch it off.
export default function DailyReportCard() {
  const { staff, restaurant, withAuth, setRestaurant } = useAuth();
  const { showToast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const isOn = restaurant.isDailyReportOn !== false;

  const toggle = async (isDailyReportOn) => {
    setIsSaving(true);
    try {
      const { restaurant: saved } = await withAuth(updateRestaurant, { isDailyReportOn });
      setRestaurant(saved);
      showToast(
        saved.isDailyReportOn ? 'Nightly report switched on' : 'Nightly report switched off',
      );
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <Switch
        label="Nightly report by email"
        description={
          isOn
            ? `About 10:30 pm on days with orders: today's orders, money and unpaid, to ${staff.email}.`
            : 'Off: no nightly email.'
        }
        checked={isOn}
        disabled={isSaving}
        onChange={toggle}
      />
    </Card>
  );
}
