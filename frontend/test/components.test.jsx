import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ItemsTable from '../src/components/ItemsTable';
import { sampleItem } from './helpers';

const inRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);

test('ItemsTable lists items with status, location and actions', () => {
  const onDelete = jest.fn();
  inRouter(<ItemsTable items={[{ ...sampleItem, notes: 'Opened' }]} onDelete={onDelete} />);
  const row = screen.getAllByRole('row')[1];
  expect(within(row).getByText('Greek yoghurt', { selector: '.item-name' })).toBeInTheDocument();
  expect(within(row).getByText('Dairy, Opened')).toBeInTheDocument();
  expect(within(row).getByText('17 Dec 2026')).toBeInTheDocument();
  expect(within(row).getByText('Expiring soon')).toBeInTheDocument();
  within(row).getByRole('button', { name: 'Delete Greek yoghurt' }).click();
  expect(onDelete).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }));
});
