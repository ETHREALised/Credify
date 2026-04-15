import { useState, useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  User,
  Mail,
  Phone,
  LogOut,
  Loader2,
  Camera,
} from "lucide-react";
import { motion } from "framer-motion";

import {
  getAuth,
  onAuthStateChanged,
  updateProfile,
  signOut,
} from "firebase/auth";

import { doc, getDoc, setDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

import { db, storage } from "../firebase";
import { useNavigate } from "react-router-dom";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    email: "",
  });

  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const photoInputRef = useRef(null);

  const auth = getAuth();
  const navigate = useNavigate();

  // ✅ LOAD USER + FIRESTORE DATA
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) {
        navigate("/");
        return;
      }

      try {
        const docRef = doc(db, "users", u.uid);
        const snap = await getDoc(docRef);

        if (snap.exists()) {
          const data = snap.data();

          setForm({
            full_name: data.full_name || u.displayName || "",
            phone: data.phone || "",
            email: data.email || u.email || "",
          });
        } else {
          setForm({
            full_name: u.displayName || "",
            phone: "",
            email: u.email || "",
          });
        }

        setUser(u);
      } catch (err) {
        console.error(err);
      }
    });

    return () => unsub();
  }, []);

  // ✅ PHOTO UPLOAD
  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setUploadingPhoto(true);

    try {
      const storageRef = ref(storage, `profiles/${user.uid}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);

      await updateProfile(user, { photoURL: url });

      setUser({ ...user, photoURL: url });
    } catch (err) {
      console.error(err);
    }

    setUploadingPhoto(false);
  };

  // ✅ SAVE PROFILE
  const handleSave = async (e) => {
    e.preventDefault();
    if (!user) return;

    setIsSaving(true);

    try {
      // update firebase auth name
      await updateProfile(user, {
        displayName: form.full_name,
      });

      // save to firestore
      await setDoc(
        doc(db, "users", user.uid),
        {
          full_name: form.full_name,
          email: form.email,
          ...(form.phone && { phone: form.phone }),
        },
        { merge: true }
      );

      setSaved(true);
      setTimeout(() => setSaved(false), 2000);

    } catch (err) {
      console.error(err);
    }

    setIsSaving(false);
  };

  // ✅ LOGOUT
  const handleLogout = async () => {
    await signOut(auth);
    navigate("/");
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  const initials =
    form.full_name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "?";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-xl mx-auto py-6"
    >
      <h1 className="text-3xl font-bold mb-8">My Profile</h1>

      {/* Avatar */}
      <Card className="mb-6">
        <CardContent className="p-6 flex items-center gap-5">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-blue-600 flex items-center justify-center text-white font-bold">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </div>

            <button
              onClick={() => photoInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center"
            >
              {uploadingPhoto ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Camera className="w-4 h-4" />
              )}
            </button>

            <input
              ref={photoInputRef}
              type="file"
              className="hidden"
              onChange={handlePhotoChange}
            />
          </div>

          <div>
            <p className="font-semibold">{form.full_name || "User"}</p>
            <p className="text-sm text-gray-500">{form.email}</p>
          </div>
        </CardContent>
      </Card>

      {/* Form */}
      <Card className="mb-6">
        <CardContent className="p-6 space-y-4">

          {/* Editable Name */}
          <div>
            <Label>Full Name</Label>
            <Input
              value={form.full_name}
              onChange={(e) =>
                setForm({ ...form, full_name: e.target.value })
              }
            />
          </div>

          {/* Email */}
          <div>
            <Label>Email</Label>
            <Input value={form.email} readOnly />
          </div>

          {/* Phone */}
          <div>
            <Label>Phone (optional)</Label>
            <Input
              value={form.phone}
              onChange={(e) =>
                setForm({ ...form, phone: e.target.value })
              }
            />
          </div>

          <Button onClick={handleSave} disabled={isSaving} className="w-full">
            {isSaving
              ? "Saving..."
              : saved
              ? "Saved!"
              : "Save Changes"}
          </Button>

        </CardContent>
      </Card>

      {/* Logout */}
      <Button
        onClick={handleLogout}
        className="w-full bg-red-500 hover:bg-red-600"
      >
        <LogOut className="w-4 h-4 mr-2" />
        Sign Out
      </Button>
    </motion.div>
  );
}