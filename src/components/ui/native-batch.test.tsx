import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";
import { Checkbox } from "./checkbox";
import { Switch } from "./switch";
import { Avatar, AvatarFallback } from "./avatar";
import { Spinner } from "./spinner";
import { Alert, AlertTitle, AlertDescription } from "./alert";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
} from "./breadcrumb";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "./collapsible";
import { Table, TableBody, TableRow, TableCell, TableCaption } from "./table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./tabs";
import { ScrollArea } from "./scroll-area";

describe("native batch public contracts", () => {
  it("preserves checkbox state and callback", () => {
    const change = vi.fn();
    render(<Checkbox aria-label="Room" onCheckedChange={change} className="size-6" />);
    const control = screen.getByRole("checkbox");
    expect(control.classList.contains("size-6")).toBe(true);
    fireEvent.click(control);
    expect(control.getAttribute("aria-checked")).toBe("true");
    expect(change).toHaveBeenCalledWith(true);
  });

  it("preserves switch state and callback", () => {
    const change = vi.fn();
    render(<Switch aria-label="Active" onCheckedChange={change} />);
    const control = screen.getByRole("switch");
    fireEvent.click(control);
    expect(control.getAttribute("aria-checked")).toBe("true");
    expect(change).toHaveBeenCalledWith(true);
  });

  it("renders avatar fallback and keeps caller sizing", () => {
    render(
      <Avatar data-testid="avatar" className="size-12">
        <AvatarFallback>KM</AvatarFallback>
      </Avatar>,
    );
    expect(screen.getByText("KM").getAttribute("data-slot")).toBe("avatar-fallback");
    expect(screen.getByTestId("avatar").classList.contains("size-12")).toBe(true);
  });

  it("preserves spinner status semantics", () => {
    render(<Spinner />);
    expect(screen.getByRole("status").getAttribute("aria-label")).toBe("Loading");
  });

  it("preserves alert title and description slots", () => {
    render(
      <Alert variant="destructive">
        <AlertTitle>Failed</AlertTitle>
        <AlertDescription>Retry</AlertDescription>
      </Alert>,
    );
    expect(screen.getByRole("alert").getAttribute("data-slot")).toBe("alert");
    expect(screen.getByText("Failed").getAttribute("data-slot")).toBe("alert-title");
    expect(screen.getByText("Retry").getAttribute("data-slot")).toBe("alert-description");
  });

  it("preserves breadcrumb navigation and current page", () => {
    render(
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/home">Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <BreadcrumbPage>Rooms</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>,
    );
    expect(screen.getByRole("navigation").getAttribute("aria-label")).toBe("breadcrumb");
    expect(screen.getByText("Rooms").getAttribute("aria-current")).toBe("page");
  });

  it("preserves collapsible disclosure", () => {
    render(
      <Collapsible>
        <CollapsibleTrigger>Show</CollapsibleTrigger>
        <CollapsibleContent>Details</CollapsibleContent>
      </Collapsible>,
    );
    const trigger = screen.getByRole("button");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Details")).toBeTruthy();
  });

  it("preserves table semantics and container", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Deluxe</TableCell>
          </TableRow>
        </TableBody>
        <TableCaption>Rooms</TableCaption>
      </Table>,
    );
    expect(screen.getByRole("table").parentElement?.getAttribute("data-slot")).toBe(
      "table-container",
    );
    expect(screen.getByRole("cell", { name: "Deluxe" })).toBeTruthy();
  });

  it("preserves tab selection and panel semantics", () => {
    render(
      <Tabs defaultValue="one">
        <TabsList>
          <TabsTrigger value="one">One</TabsTrigger>
          <TabsTrigger value="two">Two</TabsTrigger>
        </TabsList>
        <TabsContent value="one">First</TabsContent>
        <TabsContent value="two">Second</TabsContent>
      </Tabs>,
    );
    expect(screen.getByRole("tab", { name: "One" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tabpanel").textContent).toBe("First");
  });

  it("preserves scroll area content and viewport", () => {
    render(
      <ScrollArea data-testid="scroll">
        <div>Content</div>
      </ScrollArea>,
    );
    expect(
      screen.getByTestId("scroll").querySelector('[data-slot="scroll-area-viewport"]')?.textContent,
    ).toBe("Content");
  });
});
