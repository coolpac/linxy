import React, { useState } from "react";
import {
  SafeArea,
  Card,
  Cell,
  List,
  ListItem,
  Separator,
  Field,
  Switch,
  SegmentedTabs,
  ProgressBar,
  SectionTitle,
  Hint,
  BigCTA
} from ".";

// Storybook typing is omitted to avoid coupling here; runtime apps can still render.
export default {
  title: "Telegram UI/Primitives"
};

export function Playground(): JSX.Element {
  const [checked, setChecked] = useState(true);
  const [tab, setTab] = useState("one");
  return (
    <SafeArea>
      <SectionTitle>Buttons & Progress</SectionTitle>
      <ProgressBar value={64} />
      <div style={{ height: 16 }} />
      <SegmentedTabs
        options={[
          { value: "one", label: "One" },
          { value: "two", label: "Two" }
        ]}
        value={tab}
        onChange={setTab}
      />
      <div style={{ height: 16 }} />
      <Switch checked={checked} onChange={setChecked} />

      <div style={{ height: 24 }} />
      <SectionTitle>List</SectionTitle>
      <List>
        <Cell title="Profile" subtitle="@username" />
        <Separator />
        <ListItem left="Notifications" right={<Switch checked={checked} onChange={setChecked} />} />
      </List>

      <div style={{ height: 24 }} />
      <SectionTitle>Card & Field</SectionTitle>
      <Card padded>
        <Field placeholder="Ваше имя" />
        <div style={{ height: 12 }} />
        <Field as="textarea" placeholder="О себе" hint="Коротко, до 200 символов" />
        <div style={{ height: 12 }} />
        <Hint>Подсказка под полем</Hint>
      </Card>

      <BigCTA>Продолжить</BigCTA>
    </SafeArea>
  );
}



