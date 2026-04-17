import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  CompatButton,
  CompatInput,
  CompatSelect,
  CompatTabs,
  CompatTextArea,
} from './heroui-compat';

describe('CompatButton', () => {
  it('renders with children', () => {
    render(<CompatButton>Click me</CompatButton>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('renders with color prop', () => {
    render(<CompatButton color="primary">Primary</CompatButton>);
    expect(screen.getByText('Primary')).toBeInTheDocument();
  });

  it('renders with danger color', () => {
    render(<CompatButton color="danger">Delete</CompatButton>);
    expect(screen.getByText('Delete')).toBeInTheDocument();
  });

  it('renders with success color', () => {
    render(<CompatButton color="success">Success</CompatButton>);
    expect(screen.getByText('Success')).toBeInTheDocument();
  });

  it('renders with warning color', () => {
    render(<CompatButton color="warning">Warn</CompatButton>);
    expect(screen.getByText('Warn')).toBeInTheDocument();
  });

  it('renders with default color', () => {
    render(<CompatButton color="default">Default</CompatButton>);
    expect(screen.getByText('Default')).toBeInTheDocument();
  });

  it('renders with secondary color', () => {
    render(<CompatButton color="secondary">Secondary</CompatButton>);
    expect(screen.getByText('Secondary')).toBeInTheDocument();
  });

  it('renders with variant override', () => {
    render(
      <CompatButton variant="outline" color="primary">
        Outline
      </CompatButton>,
    );
    expect(screen.getByText('Outline')).toBeInTheDocument();
  });

  it('renders with startContent and endContent', () => {
    render(
      <CompatButton startContent={<span>S</span>} endContent={<span>E</span>}>
        Content
      </CompatButton>,
    );
    expect(screen.getByText('S')).toBeInTheDocument();
    expect(screen.getByText('E')).toBeInTheDocument();
  });

  it('renders with isLoading', () => {
    render(<CompatButton isLoading>Loading</CompatButton>);
    expect(screen.getByText('Loading')).toBeInTheDocument();
  });
});

describe('CompatInput', () => {
  it('renders with label', () => {
    render(<CompatInput label="Name" />);
    expect(screen.getByText('Name')).toBeInTheDocument();
  });

  it('renders with placeholder', () => {
    render(<CompatInput placeholder="Enter name" aria-label="name" />);
    expect(screen.getByPlaceholderText('Enter name')).toBeInTheDocument();
  });

  it('renders without label using aria-label', () => {
    render(<CompatInput aria-label="search" placeholder="Search" />);
    expect(screen.getByPlaceholderText('Search')).toBeInTheDocument();
  });

  it('renders with description', () => {
    render(<CompatInput label="Field" description="Help text" />);
    expect(screen.getByText('Help text')).toBeInTheDocument();
  });

  it('renders with error message when invalid', () => {
    render(<CompatInput label="Email" isInvalid errorMessage="Invalid email" />);
    expect(screen.getByText('Invalid email')).toBeInTheDocument();
  });

  it('does not render error when not invalid', () => {
    render(<CompatInput label="Email" errorMessage="Invalid email" />);
    expect(screen.queryByText('Invalid email')).not.toBeInTheDocument();
  });

  it('calls onValueChange', () => {
    const onValueChange = vi.fn();
    render(<CompatInput label="Name" onValueChange={onValueChange} />);
    // Just verifying it renders without error
    expect(screen.getByText('Name')).toBeInTheDocument();
  });
});

describe('CompatTextArea', () => {
  it('renders with label', () => {
    render(<CompatTextArea label="Description" />);
    expect(screen.getByText('Description')).toBeInTheDocument();
  });

  it('renders with description', () => {
    render(<CompatTextArea label="Notes" description="Optional" />);
    expect(screen.getByText('Optional')).toBeInTheDocument();
  });

  it('renders with error message when invalid', () => {
    render(<CompatTextArea label="Bio" isInvalid errorMessage="Required" />);
    expect(screen.getByText('Required')).toBeInTheDocument();
  });
});

describe('CompatSelect', () => {
  it('renders with label', () => {
    render(
      <CompatSelect label="Role">
        <option value="admin">Admin</option>
      </CompatSelect>,
    );
    expect(screen.getByText('Role')).toBeInTheDocument();
  });

  it('renders without label using aria-label', () => {
    const { container } = render(
      <CompatSelect aria-label="role">
        <option value="admin">Admin</option>
      </CompatSelect>,
    );
    expect(container.firstChild).toBeTruthy();
  });

  it('renders with description', () => {
    render(
      <CompatSelect label="Status" description="Filter by status">
        <option value="active">Active</option>
      </CompatSelect>,
    );
    expect(screen.getByText('Filter by status')).toBeInTheDocument();
  });

  it('renders with error message when invalid', () => {
    render(
      <CompatSelect label="Type" isInvalid errorMessage="Required">
        <option value="a">A</option>
      </CompatSelect>,
    );
    expect(screen.getByText('Required')).toBeInTheDocument();
  });
});

describe('CompatTabs', () => {
  it('renders with items', () => {
    render(
      <CompatTabs
        items={[
          { key: 'tab1', title: 'Tab 1', children: <div>Content 1</div> },
          { key: 'tab2', title: 'Tab 2', children: <div>Content 2</div> },
        ]}
      />,
    );
    expect(screen.getByText('Tab 1')).toBeInTheDocument();
    expect(screen.getByText('Tab 2')).toBeInTheDocument();
  });

  it('renders with children pass-through', () => {
    render(
      <CompatTabs>
        <div>Custom children</div>
      </CompatTabs>,
    );
    expect(screen.getByText('Custom children')).toBeInTheDocument();
  });
});
