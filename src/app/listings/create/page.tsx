
"use client";

import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ChangeEvent,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";
import CategoryFields, {
  categoryFormData,
} from "@/components/listings/CategoryFields";

type Category =
  | "COLLEGE"
  | "HOSTEL"
  | "ROOM"
  | "FOOD"
  | "TUITION"
  | "JOB"
  | "LOCAL_SERVICE"
  | "";

export default function CreateListingPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [category, setCategory] = useState<Category>("");

  const [imageFiles, setImageFiles] = useState<File[]>([]);

  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState("");

  const imagePreviews = useMemo(
    () => imageFiles.map((file) => URL.createObjectURL(file)),
    [imageFiles]
  );

  useEffect(() => {
    return () => {
      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [imagePreviews]);

  function getCurrentLocation() {
    setLocationError("");
    setError("");

    if (!navigator.geolocation) {
      setLocationError("Your browser does not support GPS location.");
      return;
    }

    setLocationLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setLocationLoading(false);
        setLocationError("");
      },
      (geoError) => {
        setLocationLoading(false);

        switch (geoError.code) {
          case geoError.PERMISSION_DENIED:
            setLocationError(
              "Location permission denied. Please allow location access in your browser."
            );
            break;
          case geoError.POSITION_UNAVAILABLE:
            setLocationError("Your current location is unavailable.");
            break;
          case geoError.TIMEOUT:
            setLocationError("Location request timed out. Please try again.");
            break;
          default:
            setLocationError("Unable to get your location.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  }

  function clearLocation() {
    setLatitude(null);
    setLongitude(null);
    setLocationError("");
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files || []);
    setError("");

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    const validFiles: File[] = [];

    for (const file of selectedFiles) {
      if (!allowedTypes.includes(file.type)) {
        setError("Only JPG, PNG and WEBP images are allowed.");
        continue;
      }

      if (file.size > 5 * 1024 * 1024) {
        setError(`${file.name} is larger than 5 MB.`);
        continue;
      }

      validFiles.push(file);
    }

    setImageFiles((previousFiles) => {
      const remainingSlots = 10 - previousFiles.length;

      if (remainingSlots <= 0) {
        setError("You can upload a maximum of 10 images.");
        return previousFiles;
      }

      if (validFiles.length > remainingSlots) {
        setError("You can upload a maximum of 10 images.");
      }

      return [...previousFiles, ...validFiles.slice(0, remainingSlots)];
    });

    event.target.value = "";
  }

  function removeImage(index: number) {
    setImageFiles((previousFiles) =>
      previousFiles.filter((_, i) => i !== index)
    );
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const uploadedImageUrls: string[] = [];

      for (const file of imageFiles) {
        const uploadData = new FormData();
        uploadData.append("image", file);

        const uploadResponse = await fetch("/api/upload", {
          method: "POST",
          body: uploadData,
        });

        const uploadResult = await uploadResponse.json();

        if (!uploadResponse.ok) {
          throw new Error(
            uploadResult.message || `Failed to upload ${file.name}.`
          );
        }

        if (!uploadResult.imageUrl) {
          throw new Error("Image upload did not return an image URL.");
        }

        uploadedImageUrls.push(uploadResult.imageUrl);
      }

      const formData = new FormData(form);

      const priceValue = String(formData.get("price") || "");
      const depositValue = String(formData.get("deposit") || "");
      const bedsValue = String(formData.get("availableBeds") || "");

      const isAccommodation =
        category === "HOSTEL" || category === "ROOM";

      const isFood = category === "FOOD";

      const data = {
        title: String(formData.get("title") || ""),
        description: String(formData.get("description") || ""),
        category,
        price: priceValue ? Number(priceValue) : null,
        address: String(formData.get("address") || ""),
        city: String(formData.get("city") || ""),
        image: uploadedImageUrls[0] || null,
        images: uploadedImageUrls,
        phone: String(formData.get("phone") || "") || null,
        ...categoryFormData(
          formData,
          category as Exclude<Category, "">
        ),

        hostelGender:
          category === "HOSTEL"
            ? String(formData.get("hostelGender") || "")
            : null,

        roomType:
          category === "ROOM"
            ? String(formData.get("roomType") || "")
            : null,

        deposit:
          isAccommodation && depositValue
            ? Number(depositValue)
            : null,

        foodAvailable:
          isAccommodation && formData.get("foodAvailable") === "on",

        wifiAvailable:
          isAccommodation && formData.get("wifiAvailable") === "on",

        attachedBathroom:
          isAccommodation && formData.get("attachedBathroom") === "on",

        laundryAvailable:
          isAccommodation && formData.get("laundryAvailable") === "on",

        availableBeds:
          isAccommodation && bedsValue
            ? Number(bedsValue)
            : null,

        foodType:
          isFood
            ? String(formData.get("foodType") || "")
            : null,

        openingTime:
          isFood
            ? String(formData.get("openingTime") || "") || null
            : null,

        closingTime:
          isFood
            ? String(formData.get("closingTime") || "") || null
            : null,

        deliveryAvailable:
          isFood && formData.get("deliveryAvailable") === "on",

        latitude,
        longitude,
      };

      const response = await fetch("/api/listings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to create listing.");
      }

      setSuccess(
        result.message || "Listing submitted successfully."
      );

      form.reset();
      setCategory("");
      setImageFiles([]);
      clearLocation();

      router.refresh();
    } catch (error) {
      console.error("Create listing error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

  const labelClass =
    "mb-2 block text-sm font-semibold text-gray-700";

  const isAccommodation =
    category === "HOSTEL" || category === "ROOM";

  const isFood = category === "FOOD";

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="text-sm font-semibold text-blue-600 hover:underline"
        >
          ← Back to Home
        </Link>

        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-7 shadow-sm sm:p-9">
          <h1 className="text-2xl font-black text-gray-900">
            Create a Listing
          </h1>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            Share a place, service or opportunity with people on Naya Thau.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="title" className={labelClass}>
                Listing Title
              </label>
              <input
                id="title"
                name="title"
                type="text"
                placeholder="Example: Room available near college"
                minLength={3}
                maxLength={120}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="category" className={labelClass}>
                Category
              </label>
              <select
                id="category"
                name="category"
                required
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as Category)
                }
                className={inputClass}
              >
                <option value="" disabled>
                  Select a category
                </option>
                <option value="COLLEGE">College</option>
                <option value="HOSTEL">Hostel</option>
                <option value="ROOM">Room</option>
                <option value="FOOD">Food & Dining</option>
                <option value="TUITION">Tuition & Tutors</option>
                <option value="JOB">Jobs & Careers</option>
                <option value="LOCAL_SERVICE">Local Services</option>
              </select>
            </div>

            {category && (
              <CategoryFields
                category={category}
                inputClass={inputClass}
                labelClass={labelClass}
              />
            )}

            {isFood && (
              <div className="space-y-5 rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    Food & Restaurant Details
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Provide information to help people discover your food business.
                  </p>
                </div>

                <div>
                  <label htmlFor="foodType" className={labelClass}>
                    Food Business Type
                  </label>
                  <select
                    id="foodType"
                    name="foodType"
                    required
                    defaultValue=""
                    className={inputClass}
                  >
                    <option value="" disabled>
                      Select food business type
                    </option>
                    <option value="RESTAURANT">Restaurant</option>
                    <option value="CAFE">Cafe</option>
                    <option value="MESS">Mess</option>
                    <option value="FAST_FOOD">Fast Food</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="openingTime" className={labelClass}>
                      Opening Time
                    </label>
                    <input
                      id="openingTime"
                      name="openingTime"
                      type="time"
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="closingTime" className={labelClass}>
                      Closing Time
                    </label>
                    <input
                      id="closingTime"
                      name="closingTime"
                      type="time"
                      required
                      className={inputClass}
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 text-sm font-medium text-gray-700">
                  <input
                    type="checkbox"
                    name="deliveryAvailable"
                    className="h-4 w-4 accent-blue-600"
                  />
                  Home Delivery Available
                </label>
              </div>
            )}

            {isAccommodation && (
              <div className="space-y-5 rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {category === "HOSTEL"
                      ? "Hostel Details"
                      : "Room Details"}
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Provide accurate accommodation information.
                  </p>
                </div>

                {category === "HOSTEL" && (
                  <div>
                    <label htmlFor="hostelGender" className={labelClass}>
                      Hostel For
                    </label>
                    <select
                      id="hostelGender"
                      name="hostelGender"
                      required
                      defaultValue=""
                      className={inputClass}
                    >
                      <option value="" disabled>
                        Select hostel type
                      </option>
                      <option value="BOYS">Boys Hostel</option>
                      <option value="GIRLS">Girls Hostel</option>
                      <option value="UNISEX">Unisex Hostel</option>
                    </select>
                  </div>
                )}

                {category === "ROOM" && (
                  <div>
                    <label htmlFor="roomType" className={labelClass}>
                      Room Type
                    </label>
                    <select
                      id="roomType"
                      name="roomType"
                      required
                      defaultValue=""
                      className={inputClass}
                    >
                      <option value="" disabled>
                        Select room type
                      </option>
                      <option value="SINGLE">Single Room</option>
                      <option value="SHARING">Sharing Room</option>
                      <option value="FLAT">Flat</option>
                      <option value="PG">Paying Guest (PG)</option>
                    </select>
                  </div>
                )}

                <div>
                  <label htmlFor="deposit" className={labelClass}>
                    Security Deposit (NPR) - Optional
                  </label>
                  <input
                    id="deposit"
                    name="deposit"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Example: 10000"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="availableBeds" className={labelClass}>
                    Available Beds / Rooms
                  </label>
                  <input
                    id="availableBeds"
                    name="availableBeds"
                    type="number"
                    min="1"
                    step="1"
                    placeholder="Example: 3"
                    className={inputClass}
                  />
                </div>

                <div>
                  <p className={labelClass}>Available Facilities</p>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      { name: "foodAvailable", label: "Food Available" },
                      { name: "wifiAvailable", label: "Wi-Fi Available" },
                      {
                        name: "attachedBathroom",
                        label: "Attached Bathroom",
                      },
                      {
                        name: "laundryAvailable",
                        label: "Laundry Available",
                      },
                    ].map((facility) => (
                      <label
                        key={facility.name}
                        className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 text-sm font-medium text-gray-700"
                      >
                        <input
                          type="checkbox"
                          name={facility.name}
                          className="h-4 w-4 accent-blue-600"
                        />
                        {facility.label}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="description" className={labelClass}>
                Description
              </label>
              <textarea
                id="description"
                name="description"
                placeholder="Describe your place or service..."
                minLength={10}
                maxLength={3000}
                rows={5}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="price" className={labelClass}>
                {isAccommodation
                  ? "Monthly Rent (NPR) - Optional"
                  : isFood
                    ? "Average Food Price (NPR) - Optional"
                    : "Price (NPR) - Optional"}
              </label>
              <input
                id="price"
                name="price"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Example: 500"
                className={inputClass}
              />
              {isAccommodation && (
                <p className="mt-1 text-xs text-gray-500">
                  Enter the monthly rent, not the security deposit.
                </p>
              )}
              {isFood && (
                <p className="mt-1 text-xs text-gray-500">
                  Enter an approximate food price or average meal cost.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="address" className={labelClass}>
                Full Address
              </label>
              <input
                id="address"
                name="address"
                type="text"
                placeholder="Example: Near Main Chowk"
                minLength={3}
                maxLength={200}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="city" className={labelClass}>
                City / Location
              </label>
              <input
                id="city"
                name="city"
                type="text"
                placeholder="Example: Kathmandu"
                minLength={2}
                maxLength={100}
                required
                className={inputClass}
              />
            </div>

            {/* GPS Location */}
            <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
              <h2 className="text-lg font-bold text-gray-900">
                Map Location
              </h2>

              <p className="mt-1 text-sm text-gray-600">
                Add the exact location of your business, hostel or room. This is optional.
              </p>

              <button
                type="button"
                onClick={getCurrentLocation}
                disabled={locationLoading || loading}
                className="mt-4 w-full rounded-xl bg-[#1877F2] px-5 py-3 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {locationLoading
                  ? "Getting Your Location..."
                  : "📍 Use My Current Location"}
              </button>

              {latitude !== null && longitude !== null && (
                <div className="mt-4 rounded-xl border border-blue-200 bg-white p-4">
                  <p className="font-bold text-green-700">
                    ✓ Location captured successfully
                  </p>

                  <p className="mt-2 break-all text-sm text-gray-600">
                    Latitude: {latitude.toFixed(6)}
                  </p>

                  <p className="mt-1 break-all text-sm text-gray-600">
                    Longitude: {longitude.toFixed(6)}
                  </p>

                  <a
                    href={`https://www.google.com/maps?q=${latitude},${longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-block text-sm font-semibold text-blue-600 hover:underline"
                  >
                    Preview on Google Maps ↗
                  </a>

                  <button
                    type="button"
                    onClick={clearLocation}
                    disabled={loading}
                    className="ml-4 text-sm font-semibold text-red-600 hover:underline"
                  >
                    Remove Location
                  </button>
                </div>
              )}

              {locationError && (
                <p role="alert" className="mt-3 text-sm text-red-600">
                  {locationError}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="phone" className={labelClass}>
                Contact Number - Optional
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                placeholder="98XXXXXXXX"
                maxLength={20}
                className={inputClass}
              />
            </div>

            {/* Multiple Image Upload */}
            <div>
              <label htmlFor="images" className={labelClass}>
                Listing Photos - Optional
              </label>

              <input
                id="images"
                name="images"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleImageChange}
                disabled={imageFiles.length >= 10 || loading}
                className={inputClass}
              />

              <div className="mt-2 flex items-center justify-between">
                <p className="text-xs text-gray-500">
                  JPG, PNG or WEBP. Maximum 5 MB per image.
                </p>
                <p className="text-xs font-bold text-blue-600">
                  {imageFiles.length}/10 photos
                </p>
              </div>

              {imagePreviews.length > 0 && (
                <div className="mt-5">
                  <p className="mb-3 text-sm font-semibold text-gray-700">
                    Photo Preview
                  </p>

                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {imagePreviews.map((preview, index) => (
                      <div
                        key={`${imageFiles[index].name}-${index}`}
                        className="relative overflow-hidden rounded-xl border border-gray-200"
                      >
                        <img
                          src={preview}
                          alt={`Listing photo ${index + 1}`}
                          className="h-36 w-full object-cover"
                        />

                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          disabled={loading}
                          className="absolute right-2 top-2 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white shadow hover:bg-red-700 disabled:opacity-50"
                        >
                          Remove
                        </button>

                        <div className="bg-gray-50 px-2 py-2 text-xs font-medium text-gray-600">
                          Photo {index + 1}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600"
              >
                {error}
              </p>
            )}

            {success && (
              <p
                role="status"
                className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700"
              >
                {success}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#1877F2] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? `Uploading ${imageFiles.length} photos & submitting...`
                : "Submit Listing"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
