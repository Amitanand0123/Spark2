import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// --- MOCK API CALL (No changes needed here) ---
const mockPoolValidationAPI = (poolData) => {
  console.log("Sending to mock ML model:", poolData);
  return new Promise((resolve) => {
    setTimeout(() => {
      const viability = Math.random();
      const response = {
        pool_viability: viability,
        suggested_expiry_time: viability < 0.5 ? null : '2h'
      };
      console.log("Mock ML model response:", response);
      resolve(response);
    }, 3000);
  });
};

export const createAndValidatePool = createAsyncThunk(
  'pool/createAndValidate',
  async (poolData, { rejectWithValue }) => {
    try {
      const response = await mockPoolValidationAPI(poolData);
      return response;
    } catch (error) {
      return rejectWithValue(error.response ? error.response.data : { message: error.message });
    }
  }
);

const poolSlice = createSlice({
  name: 'pool',
  initialState: {
    isPooling: false,
    poolDetails: null,
    modalStep: 'idle',
    error: null,
    viabilityResult: null,
  },
  reducers: {
    openPoolCreationModal: (state) => {
      state.modalStep = 'form';
    },
    // UNIVERSAL RESET
    cancelPooling: (state) => {
      state.isPooling = false;
      state.poolDetails = null;
      state.modalStep = 'idle';
      state.viabilityResult = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createAndValidatePool.pending, (state) => {
        state.modalStep = 'loading';
      })
      .addCase(createAndValidatePool.fulfilled, (state, action) => {
        state.viabilityResult = action.payload;
        // CRUCIAL CHANGE: Set isPooling to true for BOTH success and failure
        // This makes the UI transition to the PoolStatus component in either case.
        // state.isPooling = true;
        
        if (action.payload.pool_viability >= 0.5) {
          state.modalStep = 'success';
          state.isPooling = true;
          state.poolDetails = {
             expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
             // In a real app, populate with real data
             members: [{name: 'You'}], 
             itemTypes: [action.meta.arg.itemCategory], 
          };
        } else {
          state.modalStep = 'failed';
          state.poolDetails = {}; // Can keep details empty for failed state
        }
      })
      .addCase(createAndValidatePool.rejected, (state, action) => {
        // Handle actual API errors (e.g., server down)
        state.modalStep = 'idle'; // Reset to allow retry
        state.error = action.payload;
        alert(`API Error: ${action.payload.message || 'Could not connect to service.'}`);
      });
  },
});

export const { openPoolCreationModal, cancelPoolCreation, cancelPooling } = poolSlice.actions;
export default poolSlice.reducer;