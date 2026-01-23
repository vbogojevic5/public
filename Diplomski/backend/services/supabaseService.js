const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn('Supabase credentials not found. Image upload functionality will be disabled.');
}

const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

/**
 * Upload an image to Supabase storage
 * @param {Buffer} fileBuffer - The file buffer
 * @param {string} fileName - The name of the file
 * @param {string} folder - The folder in Supabase storage (e.g., 'avatars', 'organization-avatars')
 * @param {string} contentType - The content type (e.g., 'image/jpeg', 'image/png')
 * @returns {Promise<string>} The public URL of the uploaded image
 */
const uploadImage = async (fileBuffer, fileName, folder = 'avatars', contentType = 'image/jpeg') => {
  try {
    if (!supabase) {
      throw new Error('Supabase is not configured');
    }

    // Generate unique file name
    const timestamp = Date.now();
    const uniqueFileName = `${folder}/${timestamp}-${fileName}`;

    // Upload to Supabase storage
    const { data, error } = await supabase.storage
      .from('assets') // Bucket named 'assets'
      .upload(uniqueFileName, fileBuffer, {
        contentType: contentType,
        upsert: false
      });

    if (error) {
      console.error('Supabase upload error:', error);
      throw new Error('Failed to upload image to Supabase');
    }

    // Get public URL
    const { data: publicUrlData } = supabase.storage
      .from('assets')
      .getPublicUrl(uniqueFileName);

    if (!publicUrlData?.publicUrl) {
      throw new Error('Failed to get public URL for uploaded image');
    }

    return publicUrlData.publicUrl;
  } catch (error) {
    console.error('Error uploading image:', error);
    throw error;
  }
};

/**
 * Delete an image from Supabase storage
 * @param {string} filePath - The path of the file in Supabase storage
 * @returns {Promise<boolean>} True if deleted successfully
 */
const deleteImage = async (filePath) => {
  try {
    if (!supabase) {
      console.warn('Supabase is not configured. Cannot delete image.');
      return false;
    }

    // Extract file name from URL if needed
    let fileName = filePath;
    if (filePath.includes('/')) {
      const parts = filePath.split('/');
      fileName = parts[parts.length - 1];
    }

    const { error } = await supabase.storage
      .from('assets')
      .remove([fileName]);

    if (error) {
      console.error('Error deleting image:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error deleting image:', error);
    return false;
  }
};

/**
 * Validate image file
 * @param {Object} file - The file object
 * @param {number} maxSize - Maximum file size in bytes (default: 5MB)
 * @param {string[]} allowedTypes - Allowed MIME types (default: ['image/jpeg', 'image/png'])
 * @returns {Object} { valid: boolean, error?: string }
 */
const validateImageFile = (file, maxSize = 5 * 1024 * 1024, allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif']) => {
  // Check file type
  if (!allowedTypes.includes(file.mimetype)) {
    return { valid: false, error: 'Invalid file type. Allowed types: ' + allowedTypes.join(', ') };
  }

  // Check file size
  if (file.size > maxSize) {
    return { valid: false, error: `File size exceeds maximum allowed size of ${maxSize / 1024 / 1024}MB` };
  }

  return { valid: true };
};

module.exports = {
  uploadImage,
  deleteImage,
  validateImageFile,
  isConfigured: !!supabase
};

