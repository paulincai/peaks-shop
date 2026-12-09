import { useCallback, useState } from "react";

const ERROR_MESSAGES = {
  unauthenticated: "Sign in to save delivery addresses.",
  name_required: "Name is required.",
  phone_required: "Phone is required.",
  street1_required: "Street is required.",
  city_required: "City is required.",
  country_required: "Country is required.",
  create_failed: "Unable to save the address. Please try again.",
  update_failed: "Unable to update the address. Please try again.",
  delete_failed: "Unable to delete the address. Please try again.",
  not_found: "That address no longer exists.",
  invalid_request: "Please check the address details.",
};

function messageFor(error) {
  return ERROR_MESSAGES[error] || "Something went wrong. Please try again.";
}

async function request(url, options) {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data?.error || "request_failed");
    error.code = data?.error;
    throw error;
  }

  return data;
}

// Delivery addresses are persisted in MongoDB rather than kept in page state,
// so editing or deleting one in checkout changes the same record the customer
// dashboard reads. The hook owns the list and returns UI-friendly errors.
export default function useDeliveryAddresses(initialAddresses = []) {
  const [addresses, setAddresses] = useState(initialAddresses);
  const [openModal, setOpenModal] = useState(false);
  const [editDeliveryAddress, setEditDeliveryAddress] = useState(undefined);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  const toggleModal = useCallback(() => {
    setOpenModal((prev) => !prev);
    setError("");
  }, []);

  const handleAddNewAddress = useCallback(() => {
    setEditDeliveryAddress(undefined);
    setError("");
    setOpenModal(true);
  }, []);

  const handleEditDeliveryAddress = useCallback((address) => {
    setEditDeliveryAddress(address);
    setError("");
    setOpenModal(true);
  }, []);

  const handleSaveDeliveryAddress = useCallback(
    async (values) => {
      setSaving(true);
      setError("");

      const id = editDeliveryAddress?.id;

      try {
        const data = await request(
          id ? `/api/addresses/${id}` : "/api/addresses",
          {
            method: id ? "PUT" : "POST",
            body: JSON.stringify(values),
          },
        );

        const saved = data.address;

        setAddresses((prev) =>
          id
            ? prev.map((item) => (item.id === id ? saved : item))
            : [saved, ...prev],
        );
        setOpenModal(false);
        setEditDeliveryAddress(undefined);

        return saved;
      } catch (requestError) {
        setError(messageFor(requestError.code));
        return null;
      } finally {
        setSaving(false);
      }
    },
    [editDeliveryAddress],
  );

  const handleDeleteDeliveryAddress = useCallback(async (id) => {
    if (typeof window !== "undefined") {
      const confirmed = window.confirm(
        "Are you sure you want to delete this address?",
      );

      if (!confirmed) return false;
    }

    setDeletingId(id);
    setError("");

    try {
      await request(`/api/addresses/${id}`, { method: "DELETE" });
      setAddresses((prev) => prev.filter((item) => item.id !== id));

      return true;
    } catch (requestError) {
      setError(messageFor(requestError.code));
      return false;
    } finally {
      setDeletingId(null);
    }
  }, []);

  return {
    addresses,
    error,
    saving,
    deletingId,
    openModal,
    editDeliveryAddress,
    toggleModal,
    handleAddNewAddress,
    handleEditDeliveryAddress,
    handleDeleteDeliveryAddress,
    handleSaveDeliveryAddress,
  };
}
