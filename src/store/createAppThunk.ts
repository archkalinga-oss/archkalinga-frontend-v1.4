import { createAsyncThunk } from "@reduxjs/toolkit";
import type { Transport } from "@/shared/api/client";
export const createAppThunk = createAsyncThunk.withTypes<{
  extra: Transport;
}>();
